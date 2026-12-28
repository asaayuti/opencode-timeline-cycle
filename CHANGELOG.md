# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- A **Notifications** switch in **Settings → Timeline Cycle** (and on the plugin's
  settings row) to turn preset-change and fallback toasts on or off. Notifications stay
  on by default.

### Fixed

- **Last prompt** keeps stepping to earlier prompts after scrolling the timeline;
  scrolling away no longer jumps back to the newest prompt. Switching session or a
  new prompt still starts over at the newest prompt.

## [0.7.0] - 2026-12-28

### Added
- add notifications toggle

### Changed
- emphasize Timeline detail presets in metadata and README
- Revert "chore(release): v0.6.1"

### Fixed
- keep last prompt stepping after timeline scroll
- restore floating composer buttons
- move composer buttons into composer toolbar

## [0.6.0] - 2026-12-26

### Changed

- The composer's previous-message button is now **Last prompt**: the first
  press jumps to the newest user prompt in the session, so the latest prompt
  is easy to recover after a long agent reply.
  Pressing it again (without scrolling) steps to the previous prompt and so on;
  scrolling away, switching session, or a new prompt starts over at the newest
  prompt. It uses the host `Timeline` service with the previous-message command
  as fallback.
- Composer arrow icons are now stemless chevrons, and the cycle icon uses a
  matching curved two-arrow design without vertical stems. All three icons
  are centered with the same 1.5 stroke weight.

## [0.5.0] - 2026-12-26

### Added

- Hover tooltips for the previous message, next message, and timeline cycle icon buttons.

### Changed

- Composer icon buttons now rise above the composer queue so queued messages do not cover them.

### Fixed

- Centered the previous message, next message, and timeline cycle icons inside their buttons.

[Unreleased]: https://github.com/asaayuti/opencode-timeline-cycle/compare/v0.6.0...HEAD
[0.6.0]: https://github.com/asaayuti/opencode-timeline-cycle/releases/tag/v0.6.0
[0.5.0]: https://github.com/asaayuti/opencode-timeline-cycle/releases/tag/v0.5.0
