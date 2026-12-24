import ui from "@opencode/ui"

export function registerComposerButton(ctx, I18n, toggle, run) {
  const Theme = ctx.GetService("Theme")
  const themeChanged = ctx.CreateSignal()
  if (Theme && Theme.Changed && typeof Theme.Changed.Connect === "function") {
    Theme.Changed.Connect(() => themeChanged.Fire())
  }

  ctx.AddSlot({
    id: "cycle-button",
    at: "composer.before",
    order: 50,
    render: (view, props) => {
      if (!props || !props.sessionId) return null
      const version =
        String(props.sessionId) +
        ":" +
        String(toggle.changed.Version()) +
        ":" +
        String(themeChanged.Version()) +
        ":" +
        String(I18n.Locale().id)
      return view.Memo("timeline-cycle-composer-button", version, () => {
        const label = I18n.T("command.cycle")
        // Desktop's composer pill uses composer_fill(): bg_base in light, layer1 in dark.
        const dark = Theme && typeof Theme.IsDark === "function" ? Boolean(Theme.IsDark()) : false
        return ui.frame(
          {
            key: "timeline-cycle-composer-button",
            role: "button",
            label: label,
            help: label,
            focusable: true,
            w: 32,
            h: 32,
            center: true,
            radius: 8,
            fill: dark ? "surface-1" : "bg-base",
            border: "border-weak",
            borderWidth: 1,
            shadow: "raised",
            hover: "surface-hover",
            press: "surface-press",
            pin: { right: 12, bottom: 10 },
            onPress: view.Handler(() => {
              run()
            }),
          },
          [ui.icon("refresh", { size: 16, color: "text-base" })]
        )
      })
    },
  })
}
