import plugin from "@opencode/plugin"

const CATEGORY_KEYS = ["shell", "edit", "thinking", "subagents", "notices", "tools", "commentary"]
const DETAIL_KEYS = new Set(["shell", "edit", "thinking"])
const CYCLE_ORDER = ["text-only", "quiet", "compact", "detailed", "everything"]

// Mirrors `Detail::PRESETS` in Desktop's opencode-runtime/src/detail.rs.
const PRESETS = {
  everything: {
    shell: { placement: "separate", details: "expanded" },
    edit: { placement: "separate", details: "expanded" },
    thinking: { placement: "separate", details: "expanded" },
    subagents: { placement: "separate" },
    notices: { placement: "separate" },
    tools: { placement: "separate" },
    commentary: { placement: "separate" },
  },
  detailed: {
    shell: { placement: "separate", details: "expanded" },
    edit: { placement: "separate", details: "expanded" },
    thinking: { placement: "grouped", details: "collapsed" },
    subagents: { placement: "separate" },
    notices: { placement: "grouped" },
    tools: { placement: "grouped" },
    commentary: { placement: "separate" },
  },
  compact: {
    shell: { placement: "grouped", details: "collapsed" },
    edit: { placement: "grouped", details: "collapsed" },
    thinking: { placement: "grouped", details: "collapsed" },
    subagents: { placement: "separate" },
    notices: { placement: "grouped" },
    tools: { placement: "grouped" },
    commentary: { placement: "separate" },
  },
  quiet: {
    shell: { placement: "hidden", details: "collapsed" },
    edit: { placement: "grouped", details: "collapsed" },
    thinking: { placement: "hidden", details: "collapsed" },
    subagents: { placement: "separate" },
    notices: { placement: "hidden" },
    tools: { placement: "hidden" },
    commentary: { placement: "separate" },
  },
  "text-only": {
    shell: { placement: "hidden", details: "collapsed" },
    edit: { placement: "hidden", details: "collapsed" },
    thinking: { placement: "hidden", details: "collapsed" },
    subagents: { placement: "hidden" },
    notices: { placement: "hidden" },
    tools: { placement: "hidden" },
    commentary: { placement: "separate" },
  },
}

const PRESET_LABEL_KEYS = {
  everything: "preset.everything",
  detailed: "preset.detailed",
  compact: "preset.compact",
  quiet: "preset.quiet",
  "text-only": "preset.text-only",
}

function matchesPreset(detail, preset) {
  if (!detail || typeof detail !== "object") return false
  for (const key of CATEGORY_KEYS) {
    const current = detail[key] || {}
    const wanted = preset[key]
    if (current.placement !== wanted.placement) return false
    if (current.placement === "hidden" || !DETAIL_KEYS.has(key)) continue
    const currentExpanded = current.details !== "collapsed"
    const wantedExpanded = wanted.details !== "collapsed"
    if (currentExpanded !== wantedExpanded) return false
  }
  return true
}

function currentPreset(detail) {
  for (const id of CYCLE_ORDER) {
    if (matchesPreset(detail, PRESETS[id])) return id
  }
  return null
}

function nextPreset(detail) {
  const current = currentPreset(detail)
  // A custom mix has no position on the scale; Desktop's slider treats it as
  // the middle stop, so the next step lands on Detailed.
  if (!current) return "detailed"
  return CYCLE_ORDER[(CYCLE_ORDER.indexOf(current) + 1) % CYCLE_ORDER.length]
}

function mcpText(result) {
  if (!result || !Array.isArray(result.content)) return ""
  return result.content
    .filter((part) => part && part.type === "text" && typeof part.text === "string")
    .map((part) => part.text)
    .join("\n")
    .trim()
}

function unwrapRuneResponse(response) {
  if (!response || !response.ok) {
    const message =
      (response && response.error) ||
      (response &&
        response.json &&
        (response.json.message || response.json.error)) ||
      "HTTP " + String(response && response.status)
    throw new Error(message)
  }

  let body = response.json
  if (body === null || body === undefined || typeof body === "string") {
    const raw = typeof body === "string" ? body : response.text
    if (!raw) throw new Error("Empty response")
    body = JSON.parse(raw)
  }
  if (body && typeof body === "object" && "data" in body && "location" in body) {
    body = body.data
  }
  if (!body || typeof body !== "object") throw new Error("Unexpected response")

  if (body.isError) {
    throw new Error(mcpText(body) || "Rune MCP call failed")
  }

  const text = mcpText(body)
  if (text) {
    try {
      return JSON.parse(text)
    } catch (_) {
      return text
    }
  }
  if (body.structuredContent !== undefined) return body.structuredContent
  return null
}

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
  const PluginConsole = ctx.GetService("Console")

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

  function pickSession() {
    try {
      const routed = typeof Sessions.Routed === "function" ? Sessions.Routed() : null
      if (routed && routed.id) return routed
    } catch (err) {
      PluginConsole.Log("[timeline-cycle] Sessions.Routed failed: " + String((err && err.message) || err))
    }
    for (const method of ["Open", "List"]) {
      try {
        if (typeof Sessions[method] !== "function") continue
        const list = Sessions[method]()
        if (Array.isArray(list) && list.length > 0 && list[0] && list[0].id) return list[0]
      } catch (err) {
        PluginConsole.Log("[timeline-cycle] Sessions." + method + " failed: " + String((err && err.message) || err))
      }
    }
    return null
  }

  async function callRune(session, name, args) {
    const options = {
      ...(session.serverId ? { server: session.serverId } : {}),
      ...(session.directory ? { directory: session.directory } : {}),
    }
    const response = await Server.RequestAsync(
      "POST",
      "/api/experimental/mcp/rune/app/call",
      {
        sessionID: session.id,
        name: name,
        arguments: args,
      },
      options
    )
    return unwrapRuneResponse(response)
  }

  async function cycleTimeline() {
    const session = pickSession()
    if (!session) throw new Error("No session is open")

    const current = await callRune(session, "settings_get", { section: "timelineDetail" })
    const detail = current && typeof current === "object" ? current.settings : null
    if (!detail) throw new Error("Could not read timelineDetail")

    const next = nextPreset(detail)
    await callRune(session, "settings_set", {
      patch: { timelineDetail: PRESETS[next] },
    })
    return next
  }

  ctx.AddCommand({
    id: "cycle",
    title: I18n.T("command.cycle"),
    description: I18n.T("command.cycle.description"),
    keywords: "timeline detail verbosity quiet compact detailed everything pesan",
    section: "session",
    bind: "alt+o",
    editable: true,
    run: async () => {
      if (running) return
      running = true

      try {
        const next = await cycleTimeline()
        const label = I18n.T(PRESET_LABEL_KEYS[next])
        Toast.Info(I18n.T("toast.cycled", { preset: label }), I18n.T("toast.cycled.description", { preset: label }))
        PluginConsole.Log("[timeline-cycle] timeline detail -> " + next)
      } catch (err) {
        const message = String((err && err.message) || err).slice(0, 200)
        PluginConsole.Error("[timeline-cycle] direct cycle failed: " + message)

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
