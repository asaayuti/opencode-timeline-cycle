import ui from "@opencode/ui"

// Desktop draws the composer queue tray between the timeline and composer.before
// (packages/desktop/features/inbox/src/queue/view/mod.rs). Mirror its height so
// the buttons sit above queued rows instead of overlapping them.
const QUEUE_ROW_H = 33
const QUEUE_MAX_LIST_H = 148
const QUEUE_TUCK = 12
const QUEUE_COUNT_LABEL_H = 19

function queueLayoutHeight(count) {
  if (!count || count <= 0) return 0
  const listH = Math.min(count * QUEUE_ROW_H, QUEUE_MAX_LIST_H)
  const fits = count * QUEUE_ROW_H <= QUEUE_MAX_LIST_H
  const countLabelH = count > 3 ? QUEUE_COUNT_LABEL_H : 0
  const trayH = 6 + countLabelH + listH + (fits ? QUEUE_TUCK + 6 : QUEUE_TUCK)
  return trayH - QUEUE_TUCK
}

function queuedCount(resource) {
  if (!resource || resource.status !== "ready") return null
  const json = resource.json
  const items = Array.isArray(json)
    ? json
    : json && Array.isArray(json.data)
      ? json.data
      : null
  if (!items) return null
  let count = 0
  for (const item of items) {
    if (item && item.delivery === "queue") count++
  }
  return count
}

export function registerComposerButton(ctx, I18n, toggle, run) {
  const Theme = ctx.GetService("Theme")
  const Commands = ctx.GetService("Commands")
  const Server = ctx.GetService("Server")
  const Timeline = ctx.GetService("Timeline")
  const themeChanged = ctx.CreateSignal()
  const inboxChanged = ctx.CreateSignal()
  const queueCounts = new Map()
  if (Theme && Theme.Changed && typeof Theme.Changed.Connect === "function") {
    Theme.Changed.Connect(() => themeChanged.Fire())
  }
  if (Server && typeof Server.OnEvent === "function") {
    try {
      const inboxEvents = Server.OnEvent("session.inbox.")
      if (inboxEvents && typeof inboxEvents.Connect === "function") {
        inboxEvents.Connect(() => inboxChanged.Fire())
      }
    } catch (err) {}
  }

  function runCommand(id) {
    try {
      if (Commands && typeof Commands.Run === "function") Commands.Run(id)
    } catch (err) {}
  }

  const promptNav = { sessionId: "", latestId: "", targetId: "" }

  function userPromptIds(sessionId) {
    try {
      if (!Timeline || typeof Timeline.Turns !== "function") return null
      const turns = Timeline.Turns(sessionId)
      if (!Array.isArray(turns)) return null
      const ids = []
      for (const turn of turns) {
        if (turn && turn.role === "user" && turn.messageId) ids.push(turn.messageId)
      }
      return ids
    } catch (err) {
      return null
    }
  }

  function scrollToPrompt(sessionId, messageId) {
    try {
      if (!Timeline || typeof Timeline.ScrollToMessage !== "function") return false
      return Boolean(Timeline.ScrollToMessage(sessionId, messageId, { highlight: true }))
    } catch (err) {
      return false
    }
  }

  function activeMessageId() {
    try {
      if (!Timeline || typeof Timeline.ActiveMessage !== "function") return ""
      const id = Timeline.ActiveMessage()
      return id ? String(id) : ""
    } catch (err) {
      return ""
    }
  }

  // First press jumps to the newest user prompt so it comes back into view after
  // a long agent reply buried it. If the reader stays where that press landed,
  // each further press steps to the previous user prompt (and highlights it).
  // Scrolling away, switching session, or a new prompt starts over at the newest.
  function navigatePreviousPrompt(sessionId) {
    const ids = userPromptIds(sessionId)
    if (!ids || ids.length === 0) return false
    const latestId = ids[ids.length - 1]
    const stayed =
      promptNav.sessionId === sessionId &&
      promptNav.latestId === latestId &&
      promptNav.targetId &&
      activeMessageId() === promptNav.targetId
    if (stayed) {
      const index = ids.indexOf(promptNav.targetId)
      if (index <= 0) return true
      const targetId = ids[index - 1]
      if (!scrollToPrompt(sessionId, targetId)) return false
      promptNav.targetId = targetId
      return true
    }
    if (!scrollToPrompt(sessionId, latestId)) return false
    promptNav.sessionId = sessionId
    promptNav.latestId = latestId
    promptNav.targetId = latestId
    return true
  }

  function iconButton(view, key, icon, titleKey, fill, onPress) {
    const label = I18n.T(titleKey)
    return ui.frame(
      {
        key: key,
        role: "button",
        label: label,
        help: label,
        helpSide: "top",
        focusable: true,
        w: 32,
        h: 32,
        center: true,
        radius: 8,
        fill: fill,
        border: "border-weak",
        borderWidth: 1,
        shadow: "raised",
        hover: "surface-hover",
        press: "surface-press",
        onPress: view.Handler(onPress),
      },
      [ui.icon(icon, { size: 16, color: "text-base" })]
    )
  }

  ctx.AddSlot({
    id: "composer-buttons",
    at: "composer.before",
    order: 50,
    render: (view, props) => {
      if (!props || !props.sessionId) return null
      const sessionId = String(props.sessionId)
      const inboxVersion = inboxChanged.Version()
      let resourceVersion = ""
      if (Server && typeof Server.Resource === "function") {
        const encoded =
          typeof Server.EncodeUri === "function"
            ? Server.EncodeUri(sessionId)
            : encodeURIComponent(sessionId)
        try {
          const resource = Server.Resource("/api/session/" + encoded + "/inbox", inboxVersion)
          resourceVersion =
            String(resource && resource.status) + ":" + String(resource && resource.generation)
          const count = queuedCount(resource)
          if (count !== null) queueCounts.set(sessionId, count)
        } catch (err) {}
      }
      const queueCount = queueCounts.get(sessionId) || 0
      const version =
        sessionId +
        ":" +
        String(toggle.store.Version()) +
        ":" +
        String(toggle.changed.Version()) +
        ":" +
        String(themeChanged.Version()) +
        ":" +
        String(inboxVersion) +
        ":" +
        resourceVersion +
        ":" +
        String(queueCount) +
        ":" +
        String(I18n.Locale().id)
      return view.Memo("timeline-cycle-composer-buttons", version, () => {
        if (!toggle.read().buttons) return null
        // Desktop's composer pill uses composer_fill(): bg_base in light, layer1 in dark.
        const dark = Theme && typeof Theme.IsDark === "function" ? Boolean(Theme.IsDark()) : false
        const fill = dark ? "surface-1" : "bg-base"
        return ui.row(
          {
            key: "timeline-cycle-composer-buttons",
            gap: 8,
            layout: true,
            pin: { right: 12, bottom: 10 + queueLayoutHeight(queueCount) },
          },
          [
            iconButton(
              view,
              "timeline-cycle-previous-button",
              "arrow-up",
              "button.previousMessage",
              fill,
              () => {
                if (!navigatePreviousPrompt(sessionId)) runCommand("message.previous")
              }
            ),
            iconButton(
              view,
              "timeline-cycle-next-button",
              "arrow-down",
              "button.nextMessage",
              fill,
              () => runCommand("message.next")
            ),
            iconButton(
              view,
              "timeline-cycle-cycle-button",
              "cycle",
              "command.cycle",
              fill,
              () => run()
            ),
          ]
        )
      })
    },
  })
}
