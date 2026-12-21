# Launch kit

Draft copy for the first release. Replace `[GIF]` with the recorded demo and
post from your own account. Read each community's self-promotion rules first.

## Before posting

- [x] The README uses `assets/demo.gif`, an **illustration** of the timeline
      presets. It is labelled as an illustration, not a screen recording.
- [ ] Optional: replace it with a real 10–15 second recording later.
- [ ] Pin the repository on your GitHub profile.
- [ ] Set a social preview image in the GitHub repository settings.
- [ ] Check that `opencode plugin add opencode-timeline-cycle` works on a clean
      config with `experimental.mcp_apps: true` and OpenCode Desktop 2.6.6+.
      Without the flag, Alt+O only falls back to opening Settings > General.

## r/opencode

Title:

> I made Alt+O cycle OpenCode Desktop's timeline detail

Body:

> Timeline detail is buried under **Settings → General → Timeline detail**. I
> switch between Compact and Detailed a lot, so I made a small Desktop GUI
> plugin that cycles it from the session.
>
> [GIF]
>
> Install:
>
> ```sh
> opencode plugin add opencode-timeline-cycle
> ```
>
> Repo: https://github.com/asaayuti/opencode-timeline-cycle
>
> Requirements: OpenCode Desktop 2.6.6+ and
> `"experimental": { "mcp_apps": true }` in `opencode.json`. The plugin uses
> OpenCode's own rune settings tools to read and set the preset, and declares
> `server-write` so Desktop asks you to trust it once. Each Alt+O press updates
> Settings → General → Timeline detail and the timeline immediately.
>
> It also adds **Ctrl+E** to open Settings → Extensions (press it again to go
> back). If the host tool is unavailable, Alt+O falls back to opening
> Settings → General without changing the preset. The plugin API is still
> experimental, so Desktop updates may break it. Feedback and bug reports
> welcome.

## r/opencodeCLI

Post this a few days after the first one, with a different angle. Do not paste
the same text.

Title:

> Small OpenCode Desktop plugin: Alt+O cycles timeline detail

Body:

> For anyone using OpenCode Desktop alongside the CLI: I kept opening
> **Settings → General → Timeline detail** to switch between Quiet, Compact,
> and Detailed, so I wrapped it in a shortcut.
>
> [GIF]
>
> `opencode plugin add opencode-timeline-cycle`
>
> https://github.com/asaayuti/opencode-timeline-cycle
>
> It is a GUI-only plugin for OpenCode Desktop 2.6.6+, experimental, and needs
> `experimental.mcp_apps: true` in `opencode.json` so it can call the host's
> rune settings tools. It also adds Ctrl+E for Settings → Extensions. I would
> appreciate feedback from other Desktop users, especially on macOS/Windows.

## X / Twitter thread

Post 1:

> OpenCode Desktop hides Timeline detail under Settings → General.
>
> I switch between Compact and Detailed constantly, so I made a tiny plugin:
> press Alt+O to cycle it from the session.
>
> [GIF]
>
> #OpenCode #AIcoding

Post 2:

> Install:
>
> `opencode plugin add opencode-timeline-cycle`
>
> Repo: https://github.com/asaayuti/opencode-timeline-cycle
>
> OpenCode Desktop 2.6.6+ only. Enable `experimental.mcp_apps: true` in
> `opencode.json`, install, then press Alt+O from a session to cycle the
> preset. Ctrl+E opens Settings → Extensions. Experimental, uses OpenCode's
> rune settings tools internally.

Post 3:

> If you use OpenCode Desktop and this saves you a trip to Settings, a star
> helps other users find it. Issues and feedback are welcome.

## Discord (OpenCode community)

> Made a small OpenCode Desktop plugin: **Alt+O** cycles the session timeline
> detail (Messages only / Quiet / Compact / Detailed / Everything), and
> **Ctrl+E** opens Settings → Extensions (press again to go back).
>
> Requirements: OpenCode Desktop 2.6.6+ and `"experimental": { "mcp_apps": true }`
> in `opencode.json`. Each press changes the preset directly through the host's
> rune settings tools; if those are unavailable, Alt+O falls back to opening
> Settings → General without changing the preset.
>
> [GIF]
>
> `opencode plugin add opencode-timeline-cycle`
> https://github.com/asaayuti/opencode-timeline-cycle
>
> Feedback welcome — especially if you are on macOS or Windows.

## Directory submissions

- **OpenDock** — indexed automatically from npm after the `opencode-plugin`
  keyword; no PR needed.
- **opencode.im** — use its submit page if available.
- **awesome-opencode** — wait until the repo has at least 25 stars and is at
  least 30 days old. Then add `data/plugins/opencode-timeline-cycle.yaml`:

```yaml
name: OpenCode Timeline Cycle
repo: https://github.com/asaayuti/opencode-timeline-cycle
tagline: Cycle the OpenCode Desktop timeline detail with Alt+O.
description: OpenCode Desktop 2.6.6+ (GUI contract 1.22) only. Cycles the timeline detail presets (Messages only, Quiet, Compact, Detailed, Everything) with Alt+O through the host rune MCP settings tools; requires experimental.mcp_apps true. Also adds Ctrl+E for Settings > Extensions. Experimental.
min_version: "2.6.6"
```

## Rules

- Do not ask for stars in the first post; show the demo and ask for feedback.
- Do not post the same link in several subreddits or Discords on the same day.
- No star exchanges, bought stars, mass DMs, or fake accounts.
