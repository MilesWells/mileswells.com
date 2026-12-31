---
name: components
description: How to shape Svelte components in this repo. Use when writing, splitting, or reviewing a .svelte file under src/, or when no-nested-ternary reports an error.
---

# Components

A component does one job and lives in its own file. A reader opens one file and follows it top to bottom. Plain code that repeats a few lines beats a shared abstraction the reader must open to understand.

## Rules

Apply every rule to the code you write and to the code you review. Each rule ends with its reason.

1. **Keep it simple.** A component's code lives in the component. Share only plain presentational components with ordinary props and small pure functions. Reason: a reader follows one file, and abstraction moves the complexity instead of removing it.
2. **One component per use.** A prop that picks the data for the same markup is fine. A prop that picks different markup, words, or behavior is a mode. Write one component for each mode. Reason: each component then holds only its own case, with no branch for another caller.
3. **A prop exists only when the caller knows something the component does not.** If every caller passes the same value, it is not a prop. Reason: each such prop is one more thing every caller must get right.
4. **Names say what they hold.** The rule is in `CLAUDE.md`, Code. Reason: the reader learns what a value is without reading its definition.
5. **Branch with `if`/`else`, a lookup table, or a small named function.** Use one ternary per expression at most. `no-nested-ternary` enforces it. Reason: a chain of ternaries hides which condition leads to which result.
6. **State with more than two cases is one named state, not several flags.** `CopyButton.svelte` in `src/lib/components/` is the model. Reason: flags allow combinations that should not exist.
7. **A route file holds its route and its layout.** Every other component moves to `src/lib/components/`. Reason: a reader finds a component by its file name.
8. **Logic that runs without a page goes in a `.ts` file.** Reason: a script or test can import it.

## Before you finish

Run the Svelte MCP's `svelte-autofixer` on each component you changed until it reports nothing to fix, then `pnpm check` and `pnpm lint`.
