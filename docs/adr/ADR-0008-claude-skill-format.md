# ADR-0008: Claude Code skill format as Artic's native skill format

**Status:** Accepted · **Date:** 2026-07-02

## Context

Artic's AI should be extensible with packaged design/dev expertise (e.g. [ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)). Inventing a plugin format would fragment an ecosystem that already exists around Claude Code skills (`SKILL.md` + resources, frontmatter with name/description/triggers).

## Decision

Adopt the **Claude Code skill format** unchanged. Locations: `<project>/.artic/skills/` (project) and `~/.artic/skills/` (global), plus an in-app installer that clones skills from GitHub repos.

- With the `claude-agent` provider: loaded natively by the Agent SDK.
- With other providers: Artic selects relevant skills (frontmatter description/keyword match) and injects the `SKILL.md` content into the system prompt.
- The project's `docs/design.md` (see design.md format) is treated as an always-on implicit skill for design-mode AI tasks.

## Consequences

- Instant compatibility with existing community skills; no new format to document or maintain.
- Prompt-injection loading for non-Claude providers is lossy (no executable scripts, no progressive disclosure) — acceptable; documented as a provider capability difference.
- Skill content is third-party input: rendered/injected content is sandboxed from tool permissions (security agent reviews the installer and loader).
