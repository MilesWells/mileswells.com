---
name: verify
description: Prove a change to this site in a real browser, on the production build. Use after changing anything under src/ or static/, the build config, or the resume PDF, or when asked to verify, drive, or demo the site.
---

# Verify the site

The site is static HTML that SvelteKit prerenders. The proof runs against `pnpm build` output, because the dev server skips prerendering, minification, and asset hashing.

## Run the specs

```sh
pnpm test:browser                 # every spec, at desktop and phone size
pnpm test:browser landing-page    # the specs whose file name matches
```

Playwright builds the site, serves it on `localhost:4173`, and drives the installed Google Chrome. It stops the server when it exits. It refuses to start when something already listens on 4173, so the specs never test another build. When another worktree is using that port, set your own: `VERIFY_PORT=4174 pnpm test:browser`.

A failed test leaves a screenshot and a trace in `tests/results/`. Open the trace with `pnpm exec playwright show-trace <zip>`.

Every spec imports `test` from `tests/fixtures.ts`. It fails a test on any console error, uncaught exception, or failed request.

## The landing page's size

`tests/landing-page-size.spec.ts` records how many gzip bytes `/` loads, by type, and fails when a type grows. Find what grew and move it off the landing page. Change the recorded number only when the growth is the point of the PR, and give the old and new numbers in the PR's Decisions. Lower it when the page shrinks.

## Look at the page

Specs do not judge how a page looks. For a visual change, serve the build with `pnpm build && pnpm preview`, then use the Playwright MCP (`mcp__playwright__*`) from `.mcp.json`:

1. `browser_navigate` to the path.
2. `browser_take_screenshot` at 1280x900 and at 375x812, and look at both.
3. `browser_console_messages` with `level: "error"`. It must be empty.
4. `browser_close`, and stop the preview server you started.

Screenshots are kept in `~/.cache/mileswells-verify/mcp/`, outside the repo.

## Features

[features/README.md](features/README.md) maps each route to what it does and to its spec. A change to a route runs that route's spec. A new route gets a row and a spec in the same change.

## What this does not prove

- Firefox and Safari. The specs drive Chrome only.
- Cloudflare's headers, caching, and redirects. The specs use Vite's preview server. Cloudflare builds no previews of pull requests, so a passing local build stands in for a deploy check.
- Smoothness on a real phone.
