# @artic/core

Platform-agnostic editor engine: modes/selection/undo-redo (`engine/`), AST write-back (`code/`), bundler & project detection (`project/`), i18n catalog editing (`i18n/`), git operations (`git/`).

**Rule (ADR-0001):** never imports Electron or Node built-ins — only injected interfaces (`FileSystem`, `ProcessRunner`, `Terminal`, `GitBackend`).
