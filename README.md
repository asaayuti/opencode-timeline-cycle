# opencode-timeline-cycle

[![npm version](https://img.shields.io/npm/v/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![npm downloads](https://img.shields.io/npm/dm/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![license](https://img.shields.io/github/license/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle)

Press **Alt+O** in OpenCode Desktop to jump straight to the session timeline
detail setting, then pick a preset with the arrow keys or a click.

`Messages only` · `Quiet` · `Compact` · `Detailed` · `Everything`

## Why

Timeline detail lives in **Settings → General → Timeline detail**. If you switch between quiet, compact, and detailed views often, that is several clicks every time. This plugin adds one shortcut that works from the session.

## Demo

![Alt+O cycles the timeline detail](https://raw.githubusercontent.com/asaayuti/opencode-timeline-cycle/main/assets/demo.gif)

_Illustration of the timeline detail presets, not a screen recording._

## Requirements

- OpenCode Desktop 2.6.x (gui contract `1.21`)
- The plugin API is still experimental. Desktop updates may change the internal
  timeline control and break this plugin.
- Older Desktop 2.4.x used the legacy Electron GUI bundle; that host support
  was removed, so use this version on 2.6.x and the 0.1.x line on 2.4.x.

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
  "plugins": ["opencode-timeline-cycle"]
}
```

Reload OpenCode if the command does not appear immediately.

## Usage

- **Alt+O** opens Settings → General with the Timeline detail control focused.
  Pick the preset (`Messages only`, `Quiet`, `Compact`, `Detailed`,
  `Everything`) with the arrow keys or a click.
- In 0.1.x (Desktop 2.4.x), Alt+O cycled the presets directly. The 2.6.x GUI
  API exposes no way for a plugin to change the host's timeline detail
  setting, so 0.2.x stops at opening the setting for you — one press instead
  of digging through Settings.
- **Alt+E** opens Settings → Extensions.
- Rebind either command in **Settings → Shortcuts** (plugin id
  `opencode-timeline-cycle`): **Open timeline detail setting** and
  **Open extensions settings**.

## How it works

The plugin registers a Desktop command with `bind: "alt+o"` via the window
half (`plugin.defineWindow`). When it runs, it opens Settings → General with
`Layout.OpenSettings`, waits a frame for the page to mount, then moves keyboard
focus to the Timeline detail control with `Layout.Focus`.

The control's internal element key is:

```text
settings-timeline-detail
```

This is not a stable public API. The plugin does not make network requests or
collect telemetry. It also performs a one-time read-only probe of the host
`rune.settings` store name and logs the result to the plugin console; it never
writes to host stores.

## Compatibility

| OpenCode Desktop | Status |
| --- | --- |
| 2.6.x | Opens + focuses the setting (0.2.x); no direct preset cycling |
| 2.4.x | Tested on Linux (0.1.x only; legacy bundle removed from host) |
| Other versions | Not guaranteed |

The plugin is intentionally small. If a Desktop update changes the Settings
DOM, open an issue with the version and the behavior you see.

## Development

From a checkout, point OpenCode at the directory:

```jsonc
{
  "plugins": ["/absolute/path/to/opencode-timeline-cycle"]
}
```

Files:

```text
plugin.toml           Desktop GUI manifest (contract 1.21)
init.ts               Window half: Alt+O command, opens + focuses the setting
locales/en.json       English strings
locales/id.json       Indonesian strings
index.ts              Minimal server part; also defines the plugin id
package.json          npm package metadata and exports
```

There is no build step; Desktop loads the GUI folder directly.

```sh
npm pack
```

## Contributing

Issues and pull requests are welcome. Keep the plugin compatible with the
current OpenCode Desktop release and include the Desktop version in bug reports.

If this saves you a trip to Settings, a star helps others find it.

## License

MIT
