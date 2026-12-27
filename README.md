# opencode-timeline-cycle

[![npm version](https://img.shields.io/npm/v/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![npm downloads](https://img.shields.io/npm/dm/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![license](https://img.shields.io/github/license/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle)

Press **Alt+O** (or your custom shortcut) in OpenCode Desktop to cycle the built-in
**Timeline detail presets** you enable in **Settings → Timeline Cycle**:

- Turn on **any two or more presets** and Alt+O cycles them in timeline order:
  `Messages only` → `Quiet` → `Compact` → `Detailed` → `Everything`.
- Turn on **all five** to cycle every preset.
- Turn on just **two** (default: `Messages only` and `Everything`) to toggle
  between them.

Each press updates **Settings → General → Timeline detail** and the timeline immediately.
A toast names the preset that is now active.

This plugin does **not** add a new timeline view or chat sidebar. It switches OpenCode
Desktop's built-in **Timeline detail** setting, which controls how much session activity
(tools, edits, thinking, subagents, notices, commentary) the timeline shows.

## Why

**Timeline detail** lives in **Settings → General → Timeline detail** and has five presets:
`Messages only`, `Quiet`, `Compact`, `Detailed`, and `Everything`. If you switch between a
few views often, that is several clicks every time. This plugin adds one shortcut that
works from the session and lets you pick which **Timeline detail presets** it cycles
through.

## Demo

![Alt+O steps through the timeline detail presets](https://raw.githubusercontent.com/asaayuti/opencode-timeline-cycle/main/assets/demo.gif)

_Illustration of the timeline detail presets, not a screen recording._

## Requirements

- OpenCode Desktop 2.6.6+ (gui contract `1.22`)
- `experimental.mcp_apps: true` in `opencode.json`. The plugin uses the host's own
  `rune` MCP tools (`settings_get`, `settings_set`) through the local server. Desktop's
  app-call route that reaches them is gated by this flag.
- The plugin declares the `server-write` capability so it can send those settings calls
  to the local server. Desktop lists it in the trust prompt.
- The plugin API is still experimental. Desktop updates may change the settings or MCP
  surfaces and break this plugin.
- Older Desktop 2.4.x used the legacy Electron GUI bundle; that host support was removed,
  so use this version on 2.6.6+ and the 0.1.x line on 2.4.x.

## Install

From npm:

```sh
opencode plugin add opencode-timeline-cycle
```

From GitHub (development version):

```sh
opencode plugin add github:asaayuti/opencode-timeline-cycle
```

Or add it to the global `opencode.json(c)` so it loads in every Desktop window:

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "experimental": { "mcp_apps": true },
  "plugins": ["opencode-timeline-cycle"]
}
```

Reload OpenCode if the command does not appear immediately.

## Usage

- **Alt+O** cycles through the enabled timeline detail presets (default:
  **Messages only** and **Everything**).
- Three icon buttons float above the composer and any queued messages:
  **last prompt**, **next message**, and **cycle timeline detail**. They
  use the composer pill surface and show a tooltip on hover. **Last prompt**
  jumps to the newest user prompt, so it is easy to find again after a long
  agent reply; press it again (without scrolling) to
  step to the previous prompt and so on. Scrolling away, switching session, or
  a new prompt starts over at the newest prompt. **Next message** mirrors
  Ctrl+Alt+]. (Ctrl+Alt+[ still steps back through prompts as the host's
  previous-message shortcut.) Toggle **Composer buttons** off in
  **Settings → Timeline Cycle** (or on the Timeline Cycle row in
  **Settings → Extensions → Plugins**) to hide all three.
- **Settings → Timeline Cycle** shows a switch for each preset. Enable any two or more;
  at least two stay enabled. The page also has a **Notifications** switch to turn the
  preset-change and fallback toasts on or off, a shortcut control with a **Change**
  button to record a new one (press the keys; **Escape** cancels), and a **Reset to
  defaults** button that restores the default presets, **Alt+O**, composer buttons, and
  notifications. Changes apply immediately.
- Rebind **Switch timeline detail** in **Settings → Shortcuts** (plugin id
  `opencode-timeline-cycle`), or click **Change** on **Settings → Timeline Cycle**.

If the host tool is unavailable (MCP Apps flag off, an older Desktop, or a restricted
session) Alt+O opens **Settings → General** instead and says that the preset was not
changed, so the setting is still one click away.

## How it works

The window half registers a Desktop command with `bind: "alt+o"` via
`plugin.defineWindow`. On a press it:

1. Picks the routed session and its directory (or one of the open sessions).
2. Calls the local server's app-call route for the host MCP tool `settings_get` with
   `section: "timelineDetail"`.
3. Matches the returned detail object against Desktop's five presets. Picks the next
   enabled preset in timeline order, wrapping around. If the current preset is not
   enabled, it picks the next enabled preset after it. A custom mix starts at `Detailed`
   when enabled, otherwise the next enabled preset after `Detailed`.
4. Calls `settings_set` with `{ timelineDetail: <preset> }`. Desktop merges the patch and
   applies it to every live window, exactly as the Settings slider does.

The enabled subset and shortcut are saved in the plugin's `toggle` store through
`Store.Value`, so the Settings → Timeline Cycle page and both windows stay in sync. When
the shortcut changes, the plugin withdraws and re-registers its command with the new
binding. Existing installs that stored a first/second pair keep working with those two
presets enabled, and keep **Alt+O** unless they change it. The same `settings_set` path is
what Settings uses, so the slider, preset summary, and timeline update together.

## Compatibility

| OpenCode Desktop | Status |
| --- | --- |
| 2.6.6+ (contract `1.22`) | Configurable enabled presets + Settings page + composer buttons with last-prompt navigation and hover tooltips (0.6.x) |
| 2.4.x | Tested on Linux (0.1.x only; legacy bundle removed from host) |
| Other versions | Not guaranteed |

The plugin is intentionally small. If a Desktop update changes the settings or MCP
surface, open an issue with the version and the behavior you see.

## Development

From a checkout, point OpenCode at the directory:

```jsonc
{
  "plugins": ["/absolute/path/to/opencode-timeline-cycle"]
}
```

Files:

```text
plugin.toml              Desktop GUI manifest (contract 1.22)
init.ts                  Window half: timeline command and Rune fallback
lib/presets.ts           Preset definitions, toggle config, next-preset rules
lib/shortcuts.ts         Shortcut validation and recordable key chords
lib/toggle-state.ts      Store-backed toggle settings and mutation helpers
lib/cycle-command.ts     Command registration synced to the chosen shortcut
lib/composer-button.ts   Composer icon buttons: previous/next message + cycle with tooltips
lib/settings-page.ts     Settings → Timeline Cycle page (presets + shortcut recorder)
lib/rune.ts              Local server Rune app-call and response unwrapping
index.ts                 Minimal server part; also defines the plugin id
locales/en.json          English strings
locales/id.json          Indonesian strings
icons/arrow-up.svg       Previous-message icon (centred)
icons/arrow-down.svg     Next-message icon (centred)
icons/cycle.svg          Cycle timeline detail icon (centred)
package.json             npm package metadata and exports
```

There is no build step; Desktop loads the GUI folder directly. Release builds do not
hot-reload folder plugins, so after editing `init.ts` open **Settings → Extensions →
Plugins** and use **Reload** on the Timeline Cycle row. An app restart is not
needed. If Desktop asks you to trust the plugin after the files changed, accept once.

```sh
npm pack
```

The plugin talks only to the local OpenCode server (`127.0.0.1`/loopback) and sends no
telemetry.

## Contributing

Issues and pull requests are welcome. Keep the plugin compatible with the current OpenCode
Desktop release and include the Desktop version in bug reports.

If this saves you a trip to Settings, a star helps others find it.

## License

MIT