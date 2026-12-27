import ui from "@opencode/ui"
import { CYCLE_ORDER, PRESET_LABEL_KEYS, SETTINGS_PAGE_ID, isDefaultToggle } from "./presets.ts"
import { SHORTCUT_CHORDS, parseShortcut } from "./shortcuts.ts"

const RECORDER_KEY = "timeline-cycle-shortcut-recorder"

export function registerSettingsPage(ctx, I18n, toggle) {
  const Layout = ctx.GetService("Layout")
  const localChanged = ctx.CreateSignal()
  let recording = false

  function focusRecorder() {
    try {
      if (Layout && typeof Layout.Focus === "function") Layout.Focus(RECORDER_KEY)
    } catch (err) {}
  }

  function cancelRecording() {
    if (!recording) return
    recording = false
    localChanged.Fire()
  }

  async function startRecording() {
    if (recording) return
    recording = true
    localChanged.Fire()
    if (typeof task !== "undefined" && task && typeof task.wait === "function") {
      try {
        await task.wait(0)
      } catch (err) {}
    }
    focusRecorder()
  }

  function onRecorderKey(event) {
    if (!recording) return
    const keyName = event && event.keyName ? String(event.keyName) : ""
    if (keyName.toLowerCase() === "escape") {
      cancelRecording()
      return
    }
    const shortcut = parseShortcut(keyName)
    if (!shortcut) return
    recording = false
    toggle.setShortcut(shortcut)
    localChanged.Fire()
  }

  const entries = CYCLE_ORDER.map((id) => ({
    id: "timeline-cycle-preset-" + id,
    title: I18n.T("settings.search.preset", { preset: I18n.T(PRESET_LABEL_KEYS[id]) }),
    description: I18n.T("settings.some.presetDescription"),
    keywords:
      "timeline detail garis waktu shortcut pintasan preset " +
      id +
      " " +
      I18n.T(PRESET_LABEL_KEYS[id]).toLowerCase() +
      " messages only hanya teks everything semuanya quiet diam compact kompak detailed terperinci alt+o",
  }))
  entries.push(
    {
      id: "timeline-cycle-notifications",
      title: I18n.T("settings.search.notifications"),
      description: I18n.T("settings.notifications.description"),
      keywords:
        "timeline detail garis waktu notification toast notify notif show hide toggle on off tampilkan sembunyikan muncul matikan nyalakan notifikasi",
    },
    {
      id: "timeline-cycle-buttons",
      title: I18n.T("settings.search.buttons"),
      description: I18n.T("settings.buttons.description"),
      keywords:
        "timeline detail garis waktu icon button cycle previous next message show hide toggle tampilkan sembunyikan tombol",
    },
    {
      id: "timeline-cycle-shortcut",
      title: I18n.T("settings.search.shortcut"),
      description: I18n.T("settings.shortcut.description"),
      keywords:
        "timeline detail garis waktu toggle alih alt+o shortcut pintasan keybind rebind change ubah ganti record tombol",
    },
    {
      id: "timeline-cycle-reset",
      title: I18n.T("settings.search.reset"),
      description: I18n.T("settings.reset.description"),
      keywords:
        "timeline detail garis waktu toggle alih reset defaults bawaan messages only hanya teks everything semuanya alt+o",
    }
  )

  ctx.AddSetting({
    id: "notifications",
    title: I18n.T("settings.notifications.title"),
    description: I18n.T("settings.notifications.description"),
    keywords:
      "timeline detail garis waktu notification toast notify notif show hide toggle on off tampilkan sembunyikan muncul matikan nyalakan notifikasi",
    render: (view) =>
      view.Memo(
        "timeline-cycle-notifications-setting",
        String(toggle.changed.Version()) + ":" + String(I18n.Locale().id),
        () =>
          ui.switch({
            key: "timeline-cycle-notifications-plugin-switch",
            label: I18n.T("settings.notifications.title"),
            checked: toggle.read().notifications,
            onChange: view.Handler((event) =>
              toggle.setNotifications(Boolean(event && event.checked))
            ),
          })
      ),
  })

  ctx.AddSetting({
    id: "buttons",
    title: I18n.T("settings.buttons.title"),
    description: I18n.T("settings.buttons.description"),
    keywords:
      "timeline detail garis waktu icon button cycle previous next message show hide toggle tampilkan sembunyikan tombol",
    render: (view) =>
      view.Memo(
        "timeline-cycle-buttons-setting",
        String(toggle.changed.Version()) + ":" + String(I18n.Locale().id),
        () =>
          ui.switch({
            key: "timeline-cycle-buttons-plugin-switch",
            label: I18n.T("settings.buttons.title"),
            checked: toggle.read().buttons,
            onChange: view.Handler((event) => toggle.setButtons(Boolean(event && event.checked))),
          })
      ),
  })

  ctx.AddSettingsPage({
    id: SETTINGS_PAGE_ID,
    title: I18n.T("settings.title"),
    description: I18n.T("settings.description"),
    icon: "sliders",
    entries: entries,
    render: (view) =>
      view.Memo(
        "timeline-cycle-settings",
        String(toggle.store.Version()) +
          ":" +
          String(toggle.changed.Version()) +
          ":" +
          String(localChanged.Version()) +
          ":" +
          String(I18n.Locale().id) +
          ":" +
          (recording ? "recording" : "idle"),
        () => {
          const config = toggle.read()
          const rows = CYCLE_ORDER.map((id) => {
            const label = I18n.T(PRESET_LABEL_KEYS[id])
            const checked = config.selected.indexOf(id) !== -1
            return ui.settingsRow(
              {
                id: "timeline-cycle-preset-" + id,
                title: label,
                description: I18n.T("settings.some.presetDescription"),
              },
              ui.switch({
                key: "timeline-cycle-preset-switch-" + id,
                label: label,
                checked: checked,
                disabled: checked && config.selected.length <= 2,
                onChange: view.Handler((event) => toggle.togglePreset(id, Boolean(event && event.checked))),
              })
            )
          })

          const shortcutControl = recording
            ? ui.row(
                { key: "timeline-cycle-shortcut-recording", gap: 8, align: "center" },
                [
                  ui.frame(
                    {
                      key: RECORDER_KEY,
                      focusable: true,
                      keys: SHORTCUT_CHORDS,
                      onKey: view.Handler(onRecorderKey),
                      px: 10,
                      py: 5,
                      radius: 6,
                      fill: "surface-2",
                      border: "border-focus",
                      label: I18n.T("settings.shortcut.recording"),
                      onPress: view.Handler(focusRecorder),
                    },
                    [
                      ui.text(I18n.T("settings.shortcut.recording"), {
                        size: 12,
                        color: "text-base",
                      }),
                    ]
                  ),
                  ui.button({
                    key: "timeline-cycle-shortcut-cancel",
                    text: I18n.T("settings.shortcut.cancel"),
                    size: "small",
                    variant: "ghost",
                    onPress: view.Handler(cancelRecording),
                  }),
                ]
              )
            : ui.row(
                { key: "timeline-cycle-shortcut-idle", gap: 8, align: "center" },
                [
                  ui.keybind({ keys: config.shortcut }),
                  ui.button({
                    key: "timeline-cycle-shortcut-change",
                    text: I18n.T("settings.shortcut.change"),
                    size: "small",
                    variant: "ghost",
                    onPress: view.Handler(startRecording),
                  }),
                ]
              )

          rows.push(
            ui.settingsRow(
              {
                id: "timeline-cycle-notifications",
                title: I18n.T("settings.notifications.title"),
                description: I18n.T("settings.notifications.description"),
              },
              ui.switch({
                key: "timeline-cycle-notifications-switch",
                label: I18n.T("settings.notifications.title"),
                checked: config.notifications,
                onChange: view.Handler((event) =>
                  toggle.setNotifications(Boolean(event && event.checked))
                ),
              })
            ),
            ui.settingsRow(
              {
                id: "timeline-cycle-buttons",
                title: I18n.T("settings.buttons.title"),
                description: I18n.T("settings.buttons.description"),
              },
              ui.switch({
                key: "timeline-cycle-buttons-switch",
                label: I18n.T("settings.buttons.title"),
                checked: config.buttons,
                onChange: view.Handler((event) => toggle.setButtons(Boolean(event && event.checked))),
              })
            ),
            ui.settingsRow(
              {
                id: "timeline-cycle-shortcut",
                title: I18n.T("settings.shortcut.title"),
                description: I18n.T("settings.shortcut.description"),
              },
              shortcutControl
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
                disabled: isDefaultToggle(config),
                onPress: view.Handler(() => {
                  recording = false
                  toggle.reset()
                  localChanged.Fire()
                }),
              })
            )
          )

          return ui.col({ key: "timeline-cycle-page", w: "full", minW: 0, gap: 16 }, [
            ui.settingsList({ key: "timeline-cycle-presets" }, rows),
            ui.text(I18n.T("settings.some.note"), {
              key: "timeline-cycle-note",
              w: "full",
              size: 12,
              lineHeight: 17,
              color: "text-weak",
              wrap: true,
            }),
          ])
        }
      ),
  })
}
