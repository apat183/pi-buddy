# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed

- Simplified `/buddy` command parsing into small table-driven handlers without
  changing its behaviour.

## [0.1.1] - 2026-07-27

### Changed

- Re-recorded the gallery demo against the published npm package and documented
  the verified install → update release loop.

## [0.1.0] - 2026-07-27

First public release.

### Added

- Animated launch header showing the π mascot, active model and pi version.
- Live buddy widget beside the editor that reacts to agent state
  (thinking, reading, searching, writing, running, working, done, error).
- Custom working-indicator spinner frames.
- Persisted configuration at `~/.pi/agent/pi-buddy/config.json`.
- `align` setting (`left` / `right`) — the status label mirrors to the inner
  side so it always reads inward.
- `placement` setting (`aboveEditor` / `belowEditor`).
- `/buddy` subcommands: `on`, `off`, `align`, `place`, `header`, `spinner`,
  `reset`, plus an interactive `/buddy config` picker.

### Fixed

- Disabling the buddy or shutting down the session left the custom header
  installed, so the extension could not be fully turned off.

[Unreleased]: https://github.com/apat183/pi-buddy/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/apat183/pi-buddy/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/apat183/pi-buddy/releases/tag/v0.1.0
