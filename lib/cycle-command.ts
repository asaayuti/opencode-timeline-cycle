export function registerCycleCommand(ctx, I18n, toggle, run) {
  let contribution = null
  let bind = null

  function sync() {
    const shortcut = toggle.read().shortcut
    if (contribution && bind === shortcut) return
    if (contribution && typeof contribution.Withdraw === "function") contribution.Withdraw()
    bind = shortcut
    contribution = ctx.AddCommand({
      id: "cycle",
      title: I18n.T("command.cycle"),
      description: I18n.T("command.cycle.description"),
      keywords:
        "timeline detail switch toggle verbosity messages only everything quiet compact detailed all some two semua sebagian dua",
      section: "session",
      bind: shortcut,
      editable: true,
      run: run,
    })
  }

  sync()
  toggle.changed.Connect(() => sync())
}
