import plugin from "@opencode/plugin"

let running = false

export default plugin.defineWindow((ctx) => {
  const Layout = ctx.GetService("Layout")
  const Commands = ctx.GetService("Commands")
  const Toast = ctx.GetService("Toast")
  const I18n = ctx.GetService("I18n")
  const App = ctx.GetService("App")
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

  // Desktop 2.6 exposes no API for a plugin to read or change the host's
  // timeline detail preset, so Alt+O lands on Settings > General and the
  // user picks a preset there with the mouse.
  async function openSettingsPage(pageId) {
    Layout.OpenSettings(pageId)
    let route = await waitForSettings(1.2)
    if (route && route.kind === "settings") return route

    PluginConsole.Log(
      "[timeline-cycle] OpenSettings(" + String(pageId) + ") did not open Settings (route=" +
        String(route && route.kind) +
        "), trying host commands"
    )
    const opened = Commands.Run("settings.open") || Commands.Run("settings")
    PluginConsole.Log("[timeline-cycle] host command result=" + String(opened))
    route = await waitForSettings(1.2)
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
        const route = await openSettingsPage("general")
        PluginConsole.Log(
          "[timeline-cycle] route=" + String(route && route.kind) +
            " page=" + String(route && route.settingsPage)
        )
        if (route && route.kind === "settings") {
          Toast.Info(I18n.T("toast.opened"), I18n.T("toast.opened.description"))
        } else {
          Toast.Error(
            I18n.T("toast.failed"),
            "route: " + String(route && route.kind)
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
    bind: "ctrl+e",
    editable: true,
    run: async () => {
      try {
        const route = await openSettingsPage("extensions")
        PluginConsole.Log(
          "[timeline-cycle] extensions route=" + String(route && route.kind) +
            " page=" + String(route && route.settingsPage)
        )
        if (route && route.kind === "settings" && route.settingsPage === "extensions") return

        if (!route || route.kind !== "settings") {
          Toast.Error(I18n.T("toast.failed"), "route: " + String(route && route.kind))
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
        Toast.Error(I18n.T("toast.failed"), message)
      }
    },
  })
})
