# ADR-0003: recast + @babel/parser for write-back codemods

**Status:** Accepted · **Date:** 2026-07-02

## Context

Visual edits must land in the user's source as minimal diffs. Candidates: recast (format-preserving printer), ts-morph (ergonomic but reprints aggressively), raw string patching (fragile), Babel generate (reformats whole file).

## Decision

**recast** with `@babel/parser` (plugins: `jsx`, `typescript`, `decorators`) as the single write path. `@babel/traverse` for analysis (scope/free identifiers for extract-component). ts-morph allowed only for import/type resolution queries, never printing. ASTs cached per file, invalidated by chokidar.

## Consequences

- Untouched code keeps its exact formatting → reviewable diffs, the core product promise ("≥95 % of edits touch only the intended attribute" metric in PRD).
- recast's printer has known edge cases (comments in odd positions, some TS syntax) → fixture-driven codemod test suite is mandatory (tester agent).
- One parser config shared by instrumentation and write-back keeps locations consistent.
