# ADR-0006: Claude Agent SDK + Vercel AI SDK behind one provider interface

**Status:** Accepted · **Date:** 2026-07-02

## Context

Requirements: Claude via account login or API key, local models (Ollama/LM Studio), and OpenRouter — all able to call Artic's editing tools against the current selection.

## Decision

One `AiProvider` interface (`chat(req): AsyncIterable<AgentEvent>` + capability flags) with two backends:

- **`claude-agent`**: `@anthropic-ai/claude-agent-sdk` in the main process. Gets the full agent loop, permissions, native skills, subagents. Artic tools exposed as an in-process MCP server (`createSdkMcpServer`).
- **`openai-compatible`** (OpenRouter, Ollama, LM Studio): Vercel AI SDK (`@ai-sdk/openai-compatible`) + Artic's own minimal tool loop (call tools until stop, cap iterations).

Tools are defined **once** (zod schemas in `packages/ai`) and adapted to both backends: `read_file`, `search_project`, `get_selected_element` (with `capturePage` screenshot when the model has vision), `edit_element_style`, `create_component`, `run_dev_server_check`.

## Consequences

- Every provider gets grounded, tool-using editing; Claude additionally gets skills/subagents natively.
- AI edits flow through the same write-back pipeline as manual edits → same undo stack, same diffs, same read-only degradation.
- API keys in Electron `safeStorage`; Claude account login handled by the Agent SDK's own flow.
- Capability flags gate UX (e.g. hide screenshot context for non-vision local models).
