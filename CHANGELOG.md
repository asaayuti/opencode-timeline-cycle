# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.6.1] - 2026-12-26

### Fixed

- Composer icon buttons now sit in the composer toolbar instead of floating
  over the composer pill lane, so they no longer cover plugin pills from other
  plugins or add a separate row above the composer.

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

[Unreleased]: https://github.com/asaayuti/opencode-timeline-cycle/compare/v0.6.1...HEAD
[0.6.1]: https://github.com/asaayuti/opencode-timeline-cycle/releases/tag/v0.6.1
[0.6.0]: https://github.com/asaayuti/opencode-timeline-cycle/releases/tag/v0.6.0
[0.5.0]: https://github.com/asaayuti/opencode-timeline-cycle/releases/tag/v0.5.0
