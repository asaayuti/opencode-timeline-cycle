# opencode-timeline-cycle

[![npm version](https://img.shields.io/npm/v/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![npm downloads](https://img.shields.io/npm/dm/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![license](https://img.shields.io/github/license/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle)

Press **Alt+O** in OpenCode Desktop to cycle the session timeline detail:

`Messages only` → `Quiet` → `Compact` → `Detailed` → `Everything` → back to the start

Each press updates **Settings → General → Timeline detail** and the timeline immediately.
A toast names the preset that is now active.

## Why

Timeline detail lives in **Settings → General → Timeline detail**. If you switch between
quiet, compact, and detailed views often, that is several clicks every time. This plugin
adds one shortcut that works from the session.

## Demo

![Alt+O cycles the timeline detail](https://raw.githubusercontent.com/asaayuti/opencode-timeline-cycle/main/assets/demo.gif)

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

- **Alt+O** cycles the timeline detail presets directly.
- **Ctrl+E** opens Settings → Extensions (MCPs, Plugins, Skills); press it again
  while Extensions is showing to go back to the previous route/session.
- Rebind either command in **Settings → Shortcuts** (plugin id
  `opencode-timeline-cycle`): **Cycle timeline detail** and
  **Open extensions settings**.

If the host tool is unavailable (MCP Apps flag off, an older Desktop, or a restricted
session) Alt+O opens **Settings → General** instead and says that the preset was not
changed, so the setting is still one click away.

## How it works

The window half registers a Desktop command with `bind: "alt+o"` via
`plugin.defineWindow`. On a press it:

1. Picks the routed session (or one of the open sessions).
2. Calls the local server's app-call route for the host MCP tool `settings_get` with
   `section: "timelineDetail"`.
3. Matches the returned detail object against Desktop's five presets and picks the next
   one in the cycle.
4. Calls `settings_set` with `{ timelineDetail: <preset> }`. Desktop merges the patch and
   applies it to every live window, exactly as the Settings slider does.

The same `settings_set` path is what Settings uses, so the slider, preset summary, and
timeline update together. A custom mix has no preset position; the next press chooses
`Detailed`, matching the slider's middle stop.

## Compatibility

| OpenCode Desktop | Status |
| --- | --- |
| 2.6.6+ (contract `1.22`) | Direct preset cycling (0.3.x) |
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
plugin.toml           Desktop GUI manifest (contract 1.22)
init.ts               Window half: Alt+O cycle and Ctrl+E Extensions commands
index.ts              Minimal server part; also defines the plugin id
locales/en.json       English strings
locales/id.json       Indonesian strings
package.json          npm package metadata and exports
```

There is no build step; Desktop loads the GUI folder directly. Release builds do not
hot-reload folder plugins, so after editing `init.ts` open **Settings → Extensions →
Plugins** (Ctrl+E) and use **Reload** on the Timeline Cycle row. An app restart is not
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