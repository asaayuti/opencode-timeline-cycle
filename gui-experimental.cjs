const { Command, Plugin } = require("@opencode/plugin/gui")

const SLIDER = 'input[data-action="settings-timeline-detail"]'
const SETTINGS_BACK = ".settings-back"
const SETTINGS_MARKER = ".settings-tab-header"

let running = false
let cachedSlider
let refreshTimer

function remember(slider) {
  if (slider) cachedSlider = slider
  return slider
}

function findSlider() {
  return remember(document.querySelector(SLIDER))
}

function inSettings() {
  return !!document.querySelector(SETTINGS_MARKER)
}

function cycle(slider) {
  const max = Number(slider.max) || 4
  const current = Number(slider.value) || 0
  const next = (current + 1) % (max + 1)

  slider.value = String(next)

  // Solid delegates `input` to the document, so a detached slider never
  // receives the event. Its delegated handler is kept as `$$input`; call it
  // directly with the element as the event target.
  if (typeof slider.$$input === "function") {
    slider.$$input({ currentTarget: slider })
  } else {
    slider.dispatchEvent(new Event("input", { bubbles: true }))
  }

  return next
}

function waitForSlider(timeout = 2500) {
  return new Promise((resolve) => {
    const started = performance.now()

    const tick = () => {
      const slider = findSlider()

      if (slider) return resolve(slider)
      if (performance.now() - started >= timeout) return resolve(undefined)

      requestAnimationFrame(tick)
    }

    tick()
  })
}

function leaveSettings(ctx) {
  // The Settings page's own back button restores the previous route and
  // focus. It is more reliable than relying on the app's URL/history.
  const back = document.querySelector(SETTINGS_BACK)

  if (back instanceof HTMLElement) {
    back.click()
    return true
  }

  if (ctx.commands.run("common.goBack")) return true

  history.back()
  return false
}

module.exports = Plugin.define({
  i18n: {
    en: {
      "command.cycle": "Cycle timeline detail",
      "command.cycle.description": "Cycle the session timeline: Messages only, Quiet, Compact, Detailed, Everything",
      "toast.notFound": "Timeline detail control not found",
    },
    id: {
      "command.cycle": "Putar detail timeline",
      "command.cycle.description": "Putar tampilan timeline sesi: Hanya pesan, Quiet, Compact, Detailed, Everything",
      "toast.notFound": "Kontrol detail timeline tidak ditemukan",
    },
  },
  setup(ctx) {
    // Cache the live Settings slider whenever it is mounted. After the route
    // closes, the detached element keeps its input handler, so later cycles
    // update the setting without navigating back into Settings.
    findSlider()

    const observer = new MutationObserver(() => {
      if (cachedSlider?.isConnected || refreshTimer) return

      refreshTimer = setTimeout(() => {
        refreshTimer = undefined
        findSlider()
      }, 500)
    })

    if (document.documentElement) {
      observer.observe(document.documentElement, { childList: true, subtree: true })
    }

    ctx.add(Command, () => ({
      id: "cycle",
      title: ctx.t("command.cycle"),
      description: ctx.t("command.cycle.description"),
      keywords: "timeline detail verbosity quiet compact detailed everything pesan",
      section: "session",
      bind: "alt+o",
      editable: true,
      run: async () => {
        if (running) return
        running = true

        try {
          // Settings is open: use the live slider, then leave Settings.
          const live = findSlider()
          if (live) {
            cycle(live)
            queueMicrotask(() => leaveSettings(ctx))
            return
          }

          // Settings was open before: cycle the detached slider in place.
          // No route change, so the session is not replaced by Settings.
          if (cachedSlider) {
            cycle(cachedSlider)
            return
          }

          // First use after a reload: open Settings once to capture the
          // slider, change it, then return to the previous session page.
          ctx.layout.settings("general")

          const slider = await waitForSlider()

          if (!slider) {
            ctx.toast.show({ title: ctx.t("toast.notFound") })
            return
          }

          cycle(slider)
          queueMicrotask(() => leaveSettings(ctx))
        } finally {
          running = false
        }
      },
    }))

    return () => {
      observer.disconnect()
      if (refreshTimer) clearTimeout(refreshTimer)
    }
  },
})
