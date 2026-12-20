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
      config.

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
> It is experimental and uses the Settings slider internally. The first Alt+O
> after a reload opens Settings once to grab the control, then returns to the
> session; later presses are instant. Feedback and bug reports welcome.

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
> It is a GUI-only plugin (OpenCode V2 Desktop), experimental, and depends on
> Desktop's internal Settings selectors. I would appreciate feedback from other
> Desktop users, especially on macOS/Windows.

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
> Experimental, uses the Desktop Settings control internally. First press after
> a reload grabs the slider; later presses are instant.

Post 3:

> If you use OpenCode Desktop and this saves you a trip to Settings, a star
> helps other users find it. Issues and feedback are welcome.

## Discord (OpenCode community)

> Made a small OpenCode Desktop plugin: **Alt+O** cycles the session timeline
> detail (Messages only / Quiet / Compact / Detailed / Everything). The first
> press after a reload opens Settings once to grab the slider, then returns to
> the session; later presses are instant.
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
tagline: Jump to the OpenCode Desktop timeline detail setting with Alt+O.
description: OpenCode V2 only. Desktop GUI plugin that opens Settings > General at the Timeline detail control (Messages only, Quiet, Compact, Detailed, Everything). Experimental; uses an internal Desktop element key.
min_version: "2.6.0"
```

## Rules

- Do not ask for stars in the first post; show the demo and ask for feedback.
- Do not post the same link in several subreddits or Discords on the same day.
- No star exchanges, bought stars, mass DMs, or fake accounts.
