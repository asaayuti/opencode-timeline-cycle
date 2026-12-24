import plugin from "@opencode/plugin"
import ui from "@opencode/ui"

const CATEGORY_KEYS = ["shell", "edit", "thinking", "subagents", "notices", "tools", "commentary"]
const DETAIL_KEYS = new Set(["shell", "edit", "thinking"])
const CYCLE_ORDER = ["text-only", "quiet", "compact", "detailed", "everything"]
const PRESET_IDS = new Set(CYCLE_ORDER)
const DEFAULT_TOGGLE = { first: "text-only", second: "everything" }
const SETTINGS_PAGE_ID = "timeline-cycle"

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

function normalizeToggle(value) {
  const first =
    value && PRESET_IDS.has(value.first) ? value.first : DEFAULT_TOGGLE.first
  const second =
    value && PRESET_IDS.has(value.second) ? value.second : DEFAULT_TOGGLE.second
  if (first !== second) return { first: first, second: second }
  if (first !== DEFAULT_TOGGLE.first) {
    return { first: DEFAULT_TOGGLE.first, second: second }
  }
  return { first: DEFAULT_TOGGLE.first, second: DEFAULT_TOGGLE.second }
}

function nextPreset(detail, toggle) {
  const config = normalizeToggle(toggle)
  const current = currentPreset(detail)
  // The second preset is the "on" side: from the first preset, any other
  // preset, or a custom mix, Alt+O opens it; pressing again returns to the
  // first preset.
  return current === config.second ? config.first : config.second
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
    const err = new Error(message)
    if (response && typeof response.status === "number") err.status = response.status
    throw err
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
  const Store = ctx.GetService("Store")
  const PluginConsole = ctx.GetService("Console")

  const toggleStore = Store.Value("toggle", {
    first: DEFAULT_TOGGLE.first,
    second: DEFAULT_TOGGLE.second,
  })
  const settingsChanged = ctx.CreateSignal()
  toggleStore.Changed.Connect(() => settingsChanged.Fire())

  function readToggle() {
    return normalizeToggle(toggleStore.Get())
  }

  function setToggle(next) {
    toggleStore.Set(normalizeToggle(next))
  }

  function changeToggle(field, value) {
    if (!PRESET_IDS.has(value)) return
    const current = readToggle()
    if (current[field] === value) return
    const next = { first: current.first, second: current.second }
    next[field] = value
    if (next.first === next.second) {
      const other = field === "first" ? "second" : "first"
      next[other] = current[field]
    }
    setToggle(next)
  }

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

  function isRetryableRuneError(err) {
    const status = err && typeof err.status === "number" ? err.status : 0
    if (status === 403 || status === 404) return true
    const message = String((err && err.message) || err)
    return /has no tool .* its app can call/i.test(message) || /session not found/i.test(message)
  }

  async function callRune(target, name, args) {
    const session = target.session
    const directory = target.directory
    const options = {
      ...(session.serverId ? { server: session.serverId } : {}),
      ...(directory
        ? {
            directory,
            headers: { "x-opencode-directory": encodeURIComponent(directory) },
          }
        : {}),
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

  async function toggleTimeline() {
    const targets = collectTargets()
    if (targets.length === 0) throw new Error("No session is open")

    let lastErr = null
    let winner = null
    let current = null
    for (const target of targets) {
      try {
        current = await callRune(target, "settings_get", { section: "timelineDetail" })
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

    const next = nextPreset(detail, readToggle())
    await callRune(winner, "settings_set", {
      patch: { timelineDetail: PRESETS[next] },
    })
    return next
  }

  ctx.AddSettingsPage({
    id: SETTINGS_PAGE_ID,
    title: I18n.T("settings.title"),
    description: I18n.T("settings.description"),
    icon: "sliders",
    entries: [
      {
        id: "timeline-cycle-first",
        title: I18n.T("settings.search.first"),
        description: I18n.T("settings.presets.first.description"),
        keywords:
          "timeline detail garis waktu toggle alih preset messages only hanya teks everything semuanya quiet diam compact kompak detailed terperinci alt+o shortcut pintasan first pertama",
      },
      {
        id: "timeline-cycle-second",
        title: I18n.T("settings.search.second"),
        description: I18n.T("settings.presets.second.description"),
        keywords:
          "timeline detail garis waktu toggle alih preset messages only hanya teks everything semuanya quiet diam compact kompak detailed terperinci alt+o shortcut pintasan second kedua",
      },
      {
        id: "timeline-cycle-shortcut",
        title: I18n.T("settings.search.shortcut"),
        description: I18n.T("settings.shortcut.description"),
        keywords:
          "timeline detail garis waktu toggle alih alt+o shortcut pintasan keybind rebind tombol",
      },
      {
        id: "timeline-cycle-reset",
        title: I18n.T("settings.search.reset"),
        description: I18n.T("settings.reset.description"),
        keywords:
          "timeline detail garis waktu toggle alih reset defaults bawaan messages only hanya teks everything semuanya alt+o",
      },
    ],
    render: (view) =>
      view.Memo(
        "timeline-cycle-settings",
        String(toggleStore.Version()) +
          ":" +
          String(settingsChanged.Version()) +
          ":" +
          String(I18n.Locale().id),
        () => {
          const toggle = readToggle()
          const options = CYCLE_ORDER.map((id) => ({
            value: id,
            label: I18n.T(PRESET_LABEL_KEYS[id]),
          }))
          const defaults =
            toggle.first === DEFAULT_TOGGLE.first && toggle.second === DEFAULT_TOGGLE.second
          return ui.col(
            { key: "timeline-cycle-page", w: "full", minW: 0, gap: 16 },
            [
              ui.settingsList(
                { key: "timeline-cycle-presets" },
                [
                  ui.settingsRow(
                    {
                      id: "timeline-cycle-first",
                      title: I18n.T("settings.presets.first.title"),
                      description: I18n.T("settings.presets.first.description"),
                    },
                    ui.select({
                      key: "timeline-cycle-first-select",
                      label: I18n.T("settings.presets.first.title"),
                      value: toggle.first,
                      maxW: 220,
                      options: options,
                      onChange: view.Handler((event) => changeToggle("first", event && event.value)),
                    })
                  ),
                  ui.settingsRow(
                    {
                      id: "timeline-cycle-second",
                      title: I18n.T("settings.presets.second.title"),
                      description: I18n.T("settings.presets.second.description"),
                    },
                    ui.select({
                      key: "timeline-cycle-second-select",
                      label: I18n.T("settings.presets.second.title"),
                      value: toggle.second,
                      maxW: 220,
                      options: options,
                      onChange: view.Handler((event) => changeToggle("second", event && event.value)),
                    })
                  ),
                  ui.settingsRow(
                    {
                      id: "timeline-cycle-shortcut",
                      title: I18n.T("settings.shortcut.title"),
                      description: I18n.T("settings.shortcut.description"),
                    },
                    ui.keybind({ command: "opencode-timeline-cycle.cycle" })
                  ),
                  ui.settingsRow(
                    {
                      id: "timeline-cycle-reset",
                      title: I18n.T("settings.reset.title"),
                      description: I18n.T("settings.reset.description"),
                    },
                    ui.button({
                      key: "timeline-cycle-reset-button",
                      text: I18n.T("settings.reset.button"),
                      size: "small",
                      variant: "ghost",
                      disabled: defaults,
                      onPress: view.Handler(() => {
                        setToggle({
                          first: DEFAULT_TOGGLE.first,
                          second: DEFAULT_TOGGLE.second,
                        })
                      }),
                    })
                  ),
                ]
              ),
              ui.text(I18n.T("settings.swapNote"), {
                key: "timeline-cycle-swap-note",
                w: "full",
                size: 12,
                lineHeight: 17,
                color: "text-weak",
                wrap: true,
              }),
            ]
          )
        }
      ),
  })

  ctx.AddCommand({
    id: "cycle",
    title: I18n.T("command.cycle"),
    description: I18n.T("command.cycle.description"),
    keywords: "timeline detail toggle verbosity messages only everything quiet compact detailed",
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
