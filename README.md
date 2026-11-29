# opencode-timeline-cycle

[![npm version](https://img.shields.io/npm/v/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![npm downloads](https://img.shields.io/npm/dm/opencode-timeline-cycle.svg)](https://www.npmjs.com/package/opencode-timeline-cycle)
[![license](https://img.shields.io/github/license/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/asaayuti/opencode-timeline-cycle.svg)](https://github.com/asaayuti/opencode-timeline-cycle)

Press **Alt+O** in OpenCode Desktop to cycle the session timeline detail.

`Messages only` → `Quiet` → `Compact` → `Detailed` → `Everything` → back to the start

## Why

Timeline detail lives in **Settings → General → Timeline detail**. If you switch between quiet, compact, and detailed views often, that is several clicks every time. This plugin adds one shortcut that works from the session.

## Demo

![Alt+O cycles the timeline detail](https://raw.githubusercontent.com/asaayuti/opencode-timeline-cycle/main/assets/demo.gif)

_Illustration of the timeline detail presets, not a screen recording._

## Requirements

- OpenCode Desktop 2.4.x (tested with 2.4.2 on Linux)
- The plugin API is still experimental. Desktop updates may change the internal
  timeline control and break this plugin.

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

- **Alt+O** cycles the timeline detail.
- The first press after an app or plugin reload opens Settings briefly so the
  plugin can locate the timeline slider, then returns to the previous session
  page. Later presses change the timeline without opening Settings.
- If Settings is already open, Alt+O cycles the slider and closes Settings.
- Rebind it in **Settings → Shortcuts** under the command **Cycle timeline
  detail** (plugin id `opencode-timeline-cycle`).

## How it works

The plugin registers a Desktop command with `bind: "alt+o"`. On first use it
opens Settings → General, caches a reference to the internal timeline-detail
slider, and then reuses that slider element for later cycles. It invokes the
Solid `$$input` handler directly (the element is detached from the DOM after
Settings closes) and uses the Settings page's own back button to return.

It uses internal selectors:

```text
input[data-action="settings-timeline-detail"]
.settings-tab-header
.settings-back
```

These are not a stable public API. The plugin does not make network requests or
collect telemetry.

## Compatibility

| OpenCode Desktop | Status |
| --- | --- |
| 2.4.x | Tested on Linux |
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
gui-experimental.cjs  Desktop GUI command and slider handling
index.ts              Minimal server part; also defines the plugin id
package.json          npm package metadata and exports
```

The GUI bundle is shipped as a single CommonJS file; there is no build step.

```sh
npm pack
```

## Contributing

Issues and pull requests are welcome. Keep the plugin compatible with the
current OpenCode Desktop release and include the Desktop version in bug reports.

If this saves you a trip to Settings, a star helps others find it.

## License

MIT
