import plugin from "@opencode/plugin"

// Candidate native element keys of the Timeline detail control on
// Settings > General (from the host's settings element registry). Layout.Focus
// is a no-op for unknown keys, so try the plausible ones in order.
const TIMELINE_DETAIL_CONTROLS = [
  "settings-timeline-detail",
  "timeline-detail-control",
  "timeline-detail-track",
  "timeline-detail",
  "timelineDetail",
  "setting-settings-timeline-detail",
]

let running = false
let probed = false
let probeSummary = ""

// Read-only probe (once per window): are host-owned stores reachable through
// the plugin Store API? Names starting with "rune." are the host's own, so
// this likely returns null or throws; either way we never write to it here.
function probeStore(Store, PluginConsole) {
  if (probed) return probeSummary
  probed = true
  const parts = []
  for (const name of ["rune.settings", "settings.v3"]) {
    try {
      const value = Store.Value(name, null)
      const got = value && typeof value.Get === "function" ? value.Get() : undefined
      let summary
      if (got === null) summary = "null"
      else if (got === undefined) summary = "undefined"
      else if (typeof got === "object") summary = "object(" + JSON.stringify(got).length + ")"
      else summary = typeof got
      parts.push(name + "=" + summary)
      PluginConsole.Log(
        "[timeline-cycle] store read " + name + " -> " + summary +
          " head=" + String(JSON.stringify(got)).slice(0, 120)
      )
    } catch (err) {
      parts.push(name + "=ERR")
      PluginConsole.Log(
        "[timeline-cycle] store read " + name + " failed: " +
          String((err && err.message) || err).slice(0, 120)
      )
    }
  }
  probeSummary = parts.join(" ")
  return probeSummary
}

function scrollSummary(Layout, PluginConsole) {
  try {
    const value = Layout.ScrollGet("settings-list")
    PluginConsole.Log("[timeline-cycle] ScrollGet(settings-list)=" + String(value))
    return "scroll-list:" + String(value)
  } catch (err) {
    PluginConsole.Log(
      "[timeline-cycle] ScrollGet failed: " + String((err && err.message) || err)
    )
    return "scroll-list:ERR"
  }
}

export default plugin.defineWindow((ctx) => {
  const Layout = ctx.GetService("Layout")
  const Commands = ctx.GetService("Commands")
  const Toast = ctx.GetService("Toast")
  const I18n = ctx.GetService("I18n")
  const App = ctx.GetService("App")
  const Store = ctx.GetService("Store")
  const PluginConsole = ctx.GetService("Console")

  async function waitFrames(seconds) {
    if (typeof task !== "undefined" && task && typeof task.wait === "function") {
      await task.wait(seconds)
    }
  }

  function currentRoute() {
    try {
      return typeof App.Route === "function" ? App.Route() : null
    } catch (err) {
      PluginConsole.Log("[timeline-cycle] App.Route failed: " + String((err && err.message) || err))
      return null
    }
  }

  // Navigation is asynchronous: Layout.OpenSettings may only take effect on
  // a later frame, so poll the route instead of checking it immediately
  // (an immediate fallback command can toggle Settings shut again).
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

  async function openGeneralSettings() {
    // No-arg OpenSettings opens Settings at the top (documented behavior);
    // host page ids like "general" are not plugin pages and may be ignored.
    Layout.OpenSettings()
    let route = await waitForSettings(1.2)

    if (!route || route.kind !== "settings") {
      PluginConsole.Log(
        "[timeline-cycle] OpenSettings() did not open Settings (route=" +
          String(route && route.kind) +
          "), trying host commands"
      )
      const opened = Commands.Run("settings.open") || Commands.Run("settings")
      PluginConsole.Log("[timeline-cycle] host command result=" + String(opened))
      route = await waitForSettings(1.2)
    }

    if (route && route.kind === "settings") {
      PluginConsole.Log(
        "[timeline-cycle] settings open, page=" + String(route.settingsPage)
      )
      // Reveal attempt: the settings search index addresses this row as
      // "settings-timeline-detail"; OpenSettings may resolve entry ids the
      // same way search-result navigation does (scroll + mount the row).
      Layout.OpenSettings("settings-timeline-detail")
      await waitFrames(0.4)
      route = currentRoute() || route
      try {
        PluginConsole.Log(
          "[timeline-cycle] ScrollGet(settings-list)=" +
            String(Layout.ScrollGet("settings-list")) +
            " ScrollGet(settings-general-section)=" +
            String(Layout.ScrollGet("settings-general-section"))
        )
      } catch (err) {
        PluginConsole.Log(
          "[timeline-cycle] ScrollGet probe failed: " + String((err && err.message) || err)
        )
      }
    }

    return route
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
        const probe = probeStore(Store, PluginConsole)

        const route = await openGeneralSettings()
        const scroll = scrollSummary(Layout, PluginConsole)

        if (route && route.kind === "settings") {
          await waitFrames(0.5)
          for (const key of TIMELINE_DETAIL_CONTROLS) {
            Layout.Focus(key)
            PluginConsole.Log("[timeline-cycle] Focus(" + key + ") page=" + String(route.settingsPage))
            await waitFrames(0.3)
          }
          Toast.Info(
            I18n.T("toast.opened"),
            I18n.T("toast.opened.description") +
              " [page: " + String(route.settingsPage || route.kind) +
              " | " + probe + " | " + scroll + "]"
          )
        } else {
          PluginConsole.Log(
            "[timeline-cycle] settings not open (route=" + String(route && route.kind) + ")"
          )
          Toast.Info(
            I18n.T("toast.opened"),
            I18n.T("toast.opened.description") +
              " [route: " + String(route && route.kind) +
              " | " + probe + " | " + scroll + "]"
          )
        }
      } catch (err) {
        const message = String((err && err.message) || err).slice(0, 200)
        PluginConsole.Error("[timeline-cycle] failed: " + message)
        Toast.Error(I18n.T("toast.failed"), message)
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
    bind: "alt+e",
    editable: true,
    run: async () => {
      try {
        Layout.OpenSettings("extensions")
        const route = await waitForSettings(1.2)
        PluginConsole.Log(
          "[timeline-cycle] extensions route=" +
            String(route && route.kind) +
            " page=" +
            String(route && route.settingsPage)
        )
        if (!route || route.kind !== "settings") {
          Toast.Error(I18n.T("toast.failed"), "route: " + String(route && route.kind))
        }
      } catch (err) {
        const message = String((err && err.message) || err).slice(0, 200)
        PluginConsole.Error("[timeline-cycle] extensions failed: " + message)
        Toast.Error(I18n.T("toast.failed"), message)
      }
    },
  })
})
