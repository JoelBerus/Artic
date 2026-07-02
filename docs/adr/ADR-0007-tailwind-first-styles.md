# ADR-0007: Tailwind-first style write-back with inline-style fallback

**Status:** Accepted · **Date:** 2026-07-02

## Context

A property-panel change (e.g. padding 16→24) must become idiomatic code. Projects style via Tailwind, plain CSS/CSS Modules, styled-components, or inline styles. Onlook validates Tailwind-first as the best-UX path.

## Decision

Detect the project's styling system; write back in this order:

1. **Tailwind (primary, Phase 1)**: edit `className`. CSS-property→class mapping resolved against the user's own config (`resolveConfig`) so custom tokens/screens map correctly; conflicts resolved with `tailwind-merge`; computed expressions wrapped as `cn(expr, "…")`.
2. **CSS / CSS Modules / styled-components (Phase 5)**: edit the owning rule via postcss / template-literal AST.
3. **Inline `style` (universal fallback)**: always available; flagged in the UI as non-idiomatic.

When none can be applied safely (e.g. classes from an external UI library's internals), the panel becomes **read-only with "open code"** — never a guessed write.

## Consequences

- Phase 1 delivers excellent UX on the dominant stack (Vite/Next + Tailwind) without waiting on CSS-file editing.
- Arbitrary values (`p-[17px]`) cover off-scale edits; Tailwind plugins/exotic configs remain a fidelity risk — mitigated by the inline-style escape hatch and fixture tests.
