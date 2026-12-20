import plugin from "@opencode/plugin"

// Native element key of the Timeline detail control on Settings > General.
const TIMELINE_DETAIL_CONTROL = "settings-timeline-detail"

let running = false
let probed = false

// Read-only probe (once per window): are host-owned stores reachable through
// the plugin Store API? Names starting with "rune." are the host's own, so
// this likely returns null or throws; either way we never write to it.
function probeStore(Store, PluginConsole) {
  if (probed) return
  probed = true
  try {
    const value = Store.Value("rune.settings", null)
    const got = value && typeof value.Get === "function" ? value.Get() : undefined
    PluginConsole.Log(
      "[timeline-cycle] store probe rune.settings -> " +
        (got === null ? "null" : got === undefined ? "undefined" : typeof got)
    )
  } catch (err) {
    PluginConsole.Log(
      "[timeline-cycle] store probe rune.settings failed: " +
        String((err && err.message) || err).slice(0, 120)
    )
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

  function openGeneralSettings() {
    Layout.OpenSettings("general")
    const route = typeof App.Route === "function" ? App.Route() : null
    if (route && route.kind === "settings") return true
    // Fallback: host command that opens Settings (page param is not allowed
    // on host calls, so this may land on the last/open settings page).
    return Commands.Run("settings") || Commands.Run("settings.open")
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
        probeStore(Store, PluginConsole)

        openGeneralSettings()

        // The settings page needs a frame to mount before its control can
        // take focus.
        await waitFrames(0.35)
        Layout.Focus(TIMELINE_DETAIL_CONTROL)

        Toast.Info(I18n.T("toast.opened"), I18n.T("toast.opened.description"))
      } catch (err) {
        const message = String((err && err.message) || err).slice(0, 200)
        PluginConsole.Error("[timeline-cycle] failed: " + message)
        Toast.Error(I18n.T("toast.failed"), message)
      } finally {
        running = false
      }
    },
  })
})
