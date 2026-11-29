# opencode-timeline-cycle

An **experimental** OpenCode Desktop GUI plugin. Press **Alt+O** to cycle the session timeline detail.

Cycle order:

`Messages only` → `Quiet` → `Compact` → `Detailed` → `Everything` → back to the start

## Requirements

- OpenCode Desktop 2.4.x (tested with 2.4.2 on Linux)
- The plugin API is still experimental. Desktop updates may change the internal
  timeline control and break this plugin.

## Install

From GitHub (available now):

```sh
opencode plugin add github:asaayuti/opencode-timeline-cycle
```

From npm (after the package is published):

```sh
opencode plugin add opencode-timeline-cycle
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

## License

MIT
