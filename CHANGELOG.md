# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- The composer's previous-message button is now **Last prompt**: the first
  press jumps to the newest user prompt in the session and briefly highlights
  it, so the latest prompt is easy to recover after a long agent reply.
  Pressing it again (without scrolling) steps to the previous prompt and so on;
  scrolling away, switching session, or a new prompt starts over at the newest
  prompt. It uses the host `Timeline` service with the previous-message command
  as fallback.

## [0.5.0] - 2026-12-26

### Added

- Hover tooltips for the previous message, next message, and timeline cycle icon buttons.

### Changed

- Composer icon buttons now rise above the composer queue so queued messages do not cover them.

### Fixed

- Centered the previous message, next message, and timeline cycle icons inside their buttons.

[Unreleased]: https://github.com/asaayuti/opencode-timeline-cycle/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/asaayuti/opencode-timeline-cycle/releases/tag/v0.5.0
