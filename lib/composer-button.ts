export function registerComposerButton(ctx, I18n, toggle, run) {
  const Commands = ctx.GetService("Commands")

  function runCommand(id) {
    try {
      if (Commands && typeof Commands.Run === "function") Commands.Run(id)
    } catch (err) {}
  }

  function pill(id, order, icon, titleKey, onPress) {
    ctx.AddComposerPill({
      id: id,
      order: order,
      show: (props) => {
        toggle.changed.Version()
        if (!props || !props.sessionId) return null
        if (!toggle.read().buttons) return null
        return {
          label: "",
          icon: icon,
          title: I18n.T(titleKey),
        }
      },
      run: onPress,
    })
  }

  pill("previous-message", 10, "arrow-up", "button.previousMessage", () =>
    runCommand("message.previous")
  )
  pill("next-message", 20, "arrow-down", "button.nextMessage", () =>
    runCommand("message.next")
  )
  pill("cycle", 30, "cycle", "command.cycle", () => run())
}
