import plugin from "@opencode/plugin"
import { PRESET_LABEL_KEYS, PRESETS, nextPreset } from "./lib/presets.ts"
import { registerSettingsPage } from "./lib/settings-page.ts"
import { callRune, isRetryableRuneError } from "./lib/rune.ts"
import { createToggleState } from "./lib/toggle-state.ts"

let running = false
let toggling = false

export default plugin.defineWindow((ctx) => {
  const Layout = ctx.GetService("Layout")
  const Commands = ctx.GetService("Commands")
  const Toast = ctx.GetService("Toast")
  const I18n = ctx.GetService("I18n")
  const App = ctx.GetService("App")
  const Sessions = ctx.GetService("Sessions")
  const Server = ctx.GetService("Server")
  const Store = ctx.GetService("Store")
  const PluginConsole = ctx.GetService("Console")

  const toggle = createToggleState(ctx, Store)
  registerSettingsPage(ctx, I18n, toggle)

  async function waitFrames(seconds) {
    if (typeof task === "undefined" || !task || typeof task.wait !== "function") {
      throw new Error("Host task.wait is unavailable")
    }
    await task.wait(seconds)
  }

  function currentRoute() {
    try {
      return typeof App.Route === "function" ? App.Route() : null
    } catch (err) {
      PluginConsole.Log("[timeline-cycle] App.Route failed: " + String((err && err.message) || err))
      return null
    }
  }

  // Navigation is asynchronous, so poll the route instead of checking it
  // immediately (an immediate fallback command can toggle Settings shut).
  async function waitForSettings(maxSeconds) {
    const step = 0.2
    let waited = 0
    let route = currentRoute()
    while ((!route || route.kind !== "settings") && waited < maxSeconds) {
      await waitFrames(step)
      waited += step
      route = currentRoute()
    }
    return route
  }

  async function openSettingsPage(pageId) {
    Layout.OpenSettings(pageId)
    let route = await waitForSettings(1.2)
    if (route && route.kind === "settings") return route

    // Re-check before the fallback: the host "settings" command toggles
    // Settings, so running it while Settings is already open would close it.
    route = currentRoute()
    if (route && route.kind === "settings") return route

    PluginConsole.Log(
      "[timeline-cycle] OpenSettings(" + String(pageId) + ") did not open Settings (route=" +
        String(route && route.kind) +
        "), trying host command"
    )
    const opened = Commands.Run("settings")
    PluginConsole.Log("[timeline-cycle] host command result=" + String(opened))
    route = await waitForSettings(1.2)
    return route
  }

  async function leaveSettings() {
    const backed = Commands.Run("back")
    if (!backed) return false

    const step = 0.15
    let waited = 0
    let route = currentRoute()
    while (route && route.kind === "settings" && waited < 1.2) {
      await waitFrames(step)
      waited += step
      route = currentRoute()
    }
    return !route || route.kind !== "settings"
  }

  function collectSessions() {
    const seen = new Set()
    const ordered = []
    const add = (session) => {
      if (!session || !session.id) return
      const key = String(session.serverId || "") + "\0" + String(session.id)
      if (seen.has(key)) return
      seen.add(key)
      ordered.push(session)
    }

    try {
      const routed = typeof Sessions.Routed === "function" ? Sessions.Routed() : null
      add(routed)
    } catch (err) {
      PluginConsole.Log("[timeline-cycle] Sessions.Routed failed: " + String((err && err.message) || err))
    }

    for (const method of ["Open", "List"]) {
      try {
        if (typeof Sessions[method] !== "function") continue
        const list = Sessions[method]()
        if (!Array.isArray(list)) continue
        const items =
          method === "List"
            ? list.slice().sort((a, b) => (Number(b && b.updated) || 0) - (Number(a && a.updated) || 0))
            : list
        for (const item of items) add(item)
      } catch (err) {
        PluginConsole.Log("[timeline-cycle] Sessions." + method + " failed: " + String((err && err.message) || err))
      }
    }

    return ordered
  }

  function collectTargets() {
    const sessions = collectSessions()
    if (sessions.length === 0) return []

    const route = currentRoute()
    const primaryServer =
      (route && route.server) ||
      (sessions[0] && sessions[0].serverId) ||
      ""
    const fallbackSession =
      sessions.find((s) => String(s.serverId || "") === String(primaryServer)) ||
      sessions[0]

    const seen = new Set()
    const targets = []
    const addTarget = (session, directory) => {
      if (!session || !session.id) return
      const dir = typeof directory === "string" ? directory : ""
      const key = String(session.serverId || "") + "\0" + dir
      if (seen.has(key)) return
      seen.add(key)
      targets.push({ session, directory: dir })
    }

    // On a draft ("New session") route, Sessions.Routed() is null, so try the
    // active route's directory first before falling back to other sessions.
    if (route && route.directory) {
      addTarget(fallbackSession, route.directory)
    }
    for (const session of sessions) {
      addTarget(session, session.directory)
    }
    return targets
  }

  async function toggleTimeline() {
    const targets = collectTargets()
    if (targets.length === 0) throw new Error("No session is open")

    let lastErr = null
    let winner = null
    let current = null
    for (const target of targets) {
      try {
        current = await callRune(Server, target, "settings_get", { section: "timelineDetail" })
        winner = target
        break
      } catch (err) {
        lastErr = err
        if (!isRetryableRuneError(err)) throw err
        PluginConsole.Log(
          "[timeline-cycle] rune settings_get skipped for dir=" +
            String(target.directory || "<none>") +
            ": " +
            String((err && err.message) || err)
        )
      }
    }
    if (!winner) throw lastErr || new Error("No session with Rune settings access is open")

    const detail = current && typeof current === "object" ? current.settings : null
    if (!detail) throw new Error("Could not read timelineDetail")

    const next = nextPreset(detail, toggle.read())
    await callRune(Server, winner, "settings_set", {
      patch: { timelineDetail: PRESETS[next] },
    })
    return next
  }

  ctx.AddCommand({
    id: "cycle",
    title: I18n.T("command.cycle"),
    description: I18n.T("command.cycle.description"),
    keywords: "timeline detail switch toggle verbosity messages only everything quiet compact detailed all some two semua sebagian dua",
    section: "session",
    bind: "alt+o",
    editable: true,
    run: async () => {
      if (running) return
      running = true

      try {
        const next = await toggleTimeline()
        const label = I18n.T(PRESET_LABEL_KEYS[next])
        Toast.Info(I18n.T("toast.cycled", { preset: label }), I18n.T("toast.cycled.description", { preset: label }))
        PluginConsole.Log("[timeline-cycle] timeline detail -> " + next)
      } catch (err) {
        const message = String((err && err.message) || err).slice(0, 200)
        PluginConsole.Error("[timeline-cycle] direct toggle failed: " + message)

        // Keep the previous fallback: if the host tool is unavailable (older
        // Desktop, MCP Apps flag off, or denied), open Settings > General.
        try {
          const route = await openSettingsPage("general")
          if (route && route.kind === "settings") {
            Toast.Error(I18n.T("toast.fallback"), I18n.T("toast.fallback.description"))
          } else {
            Toast.Error(I18n.T("toast.failed"), message)
          }
        } catch (fallbackErr) {
          const fallbackMessage = String((fallbackErr && fallbackErr.message) || fallbackErr).slice(0, 200)
          PluginConsole.Error("[timeline-cycle] fallback failed: " + fallbackMessage)
          Toast.Error(I18n.T("toast.failed"), message)
        }
      } finally {
        running = false
      }
    },
  })

  ctx.AddCommand({
    id: "extensions",
    title: I18n.T("command.extensions"),
    description: I18n.T("command.extensions.description"),
    keywords: "extensions plugins mcps skills manage addon",
    section: "general",
    bind: "ctrl+e",
    editable: true,
    run: async () => {
      if (toggling) return
      toggling = true
      try {
        const before = currentRoute()
        if (
          before &&
          before.kind === "settings" &&
          String(before.settingsPage || "") === "extensions"
        ) {
          const left = await leaveSettings()
          PluginConsole.Log("[timeline-cycle] toggle extensions closed=" + String(left))
          if (left) return
        }

        const route = await openSettingsPage("extensions")
        PluginConsole.Log(
          "[timeline-cycle] extensions route=" + String(route && route.kind) +
            " page=" + String(route && route.settingsPage)
        )
        if (route && route.kind === "settings" && route.settingsPage === "extensions") return

        if (!route || route.kind !== "settings") {
          Toast.Error(I18n.T("toast.extensionsError"), "route: " + String(route && route.kind))
          return
        }

        // Unknown page ids land on a blank plugin-namespaced page; go back
        // to the Settings top page and point at the nav instead.
        if (String(route.settingsPage || "").startsWith("opencode-timeline-cycle.")) {
          Layout.OpenSettings()
          await waitFrames(0.3)
        }
        Toast.Info(I18n.T("command.extensions"), I18n.T("toast.extensionsFailed"))
      } catch (err) {
        const message = String((err && err.message) || err).slice(0, 200)
        PluginConsole.Error("[timeline-cycle] extensions failed: " + message)
        Toast.Error(I18n.T("toast.extensionsError"), message)
      } finally {
        toggling = false
      }
    },
  })
})
