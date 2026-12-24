import ui from "@opencode/ui"
import { CYCLE_ORDER, PRESET_LABEL_KEYS, SETTINGS_PAGE_ID, isDefaultToggle } from "./presets.ts"

export function registerSettingsPage(ctx, I18n, toggle) {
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
      id: "timeline-cycle-shortcut",
      title: I18n.T("settings.search.shortcut"),
      description: I18n.T("settings.shortcut.description"),
      keywords: "timeline detail garis waktu toggle alih alt+o shortcut pintasan keybind rebind tombol",
    },
    {
      id: "timeline-cycle-reset",
      title: I18n.T("settings.search.reset"),
      description: I18n.T("settings.reset.description"),
      keywords:
        "timeline detail garis waktu toggle alih reset defaults bawaan messages only hanya teks everything semuanya alt+o",
    }
  )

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
          String(I18n.Locale().id),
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

          rows.push(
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
                disabled: isDefaultToggle(config),
                onPress: view.Handler(() => toggle.reset()),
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
