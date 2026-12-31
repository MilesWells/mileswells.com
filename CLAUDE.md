# mileswells.com

Online business card: a single static resume page. SvelteKit (adapter-static, prerendered), Svelte 5, Tailwind 4, TypeScript, pnpm.

## Standards

The coding and process rules for this repo come from the Claude Code plugins `ai-standard`, `ai-standard-typescript`, `ai-standard-tailwind`, `ai-standard-svelte`. Your context must have a heading "<plugin> rules are loaded" for each one. If one is missing, do no work. Say which one is missing and that `~/code/ai-standard/setup/ai-standard.ts setup` reports what it needs, then stop.

This file adds what only this repo needs: its commands, its domain rules, and its exceptions. It wins wherever it and the plugins disagree.

## How to work

Use `pstack:poteto-mode` for every task. When pstack and `mattpocock-skills` both offer a skill for the task, such as TDD, prototyping, debugging, or code review, use the pstack one.

This repo is public, and so are its issues. Keep credentials, account names, and details of private projects out of every file, commit, issue, and pull request.

### Planning

Plan work that spans more than one PR with poteto-mode's multi-phase-plan playbook, and deliver it with its autopilot-stack playbook as one linear stack of small PRs. Write the plan as one GitHub issue that lists the PRs in stack order; each PR links the issue. Start each step with its PR number, as in `1. [ ] #63. Keep the scrollbar off`, and start the PR description with `Part of #<plan>`. `pnpm tidy` ticks these steps, and closes the plan once every step is merged and cleaned up. A PR that finishes a single issue says `Fixes #<issue>`, because GitHub does not close issues from a merge into a feature branch.

### Questions and decisions

Answer each of your own questions before you put any to me. Give a recommendation and a one-line reason, then sort it:

- **Observable.** A command, test, or throwaway prototype can settle it. Run that and act on the result.
- **Mine.** Product or content intent that the code and docs do not show, or an irreversible or outward-facing action. Ask me, with your recommendation.
- **Decided.** Everything else. Act on your recommendation and keep working.

End the turn with the decided items as `D1`, `D2`, and so on, one line each, after any questions for me. Each number names one decision for the whole session; a new decision takes the next free number. I reply only to overrule one, as in "D4: no, keep the grid". A turn with no override approves every listed item.

Put each PR's decisions, with their full reasons, in a **Decisions** section of its description, so the reasoning stays where I review.

When I run an interview skill such as `grill-me`, or a skill I run starts one, its rules govern: put every decision to me and wait for my answers.

### Teaching docs

Save the final output of every `/pstack:teach` and `/mattpocock-skills:teach` run under `docs/teach/`. Do not leave a teaching result only in the conversation. A lesson about this site is one Markdown file at the root of that directory, named `NN-slug.md` with the next free number. A lesson about a technology goes in `docs/teach/<technology>/`.

## Commands

- `pnpm dev` — dev server
- `pnpm check` — svelte-check (types)
- `pnpm lint` — `prettier --check . && eslint .` (both must pass)
- `pnpm format` — prettier --write
- `pnpm build` — static build into `build/`
- `pnpm test:browser` — build the site and drive it in Chrome (needs Google Chrome)
- `pnpm tidy` — remove the worktrees and branches of merged work, then tick and close the GitHub issues that work finished; `pnpm tidy:dry-run` prints what it would do
- `pnpm music:data` — regenerate the collection data from `discogs-export.csv` and `scripts/music/curation.ts` (needs a Discogs token in `.env` for records it has not fetched before)
- `pnpm music:covers` — collect the covers after `pnpm music:data` (needs `ffmpeg`). To supply a cover yourself, save it as `cover-photos/<album id>.jpg`. `src/lib/music/missing-covers.json` lists the albums without one
- `python3 scripts/build_resume.py` — regenerate `static/miles-wells-resume.pdf` (needs `reportlab`)

## Conventions

- Svelte 5 runes only (`$props`, `$state`, snippets, `onclick=`); no legacy syntax (`export let`, `<slot>`, `on:`, `class:`).
- Run Validation and fix any issues
- Put a blank line between sibling DOM nodes in markup (elements, components, blocks), but not between SVG children or `<head>` children.
- Site content (resume text, contact details, titles, dates, meta description) is hand-written and hardcoded; job data lives in `src/lib/jobs.ts`. Never change or reword content unless specifically asked, even while refactoring or restyling.
- Theme tokens (space/cobalt/azure/cyan/ice/amber) and fonts are defined in `src/routes/layout.css`; use them instead of raw hex. Dark theme only. The landing page has no animation, except the record jump that leaves for `/sweet-tunes` and returns. `/sweet-tunes` may animate.
- Icons and manifest are static files in `static/`, linked from `src/app.html`.
- The resume PDF is generated by `scripts/build_resume.py`, which duplicates the site content. When site content changes, update the script to match, regenerate the PDF, and check it is still one page with no single-word last lines.
- Body text must stay WCAG AA contrast on the dark background.

### Code

- Names say what they hold. A name for a concept in `GLOSSARY.md` uses the glossary term. A name that holds an id ends in `Id`. The rule applies to new and changed names, so do not rename others on the way past.
- Do not write comments, in any language. JSDoc and docstrings are comments too. Only tool directives are allowed, such as `eslint-disable-next-line` or `svelte-ignore`, and without an explanation after them. `eslint/no-comments.js` enforces this in scripts, components, and stylesheets. Nothing enforces it in shell and Python.
- Let the code explain itself, first through descriptive names. Name the reason when it is not obvious: a constant, a condition, or a function can carry it. A test title can say what must stay true, and a pull request's **Decisions** section can say why.
- Treat a function that is hard to name as a sign that it does too much. Break it up until each part has a plain name.
- Shape every component by `.claude/skills/components/SKILL.md`. Read it before you write or review one.

### Tests

- Before you add a test, look for one that already runs the same code, and extend it.
- Test each behavior once, in the cheapest layer that can show it.
- Prove a new test by breaking the code it guards and watching it fail, then restore the code.
- Do not test what the type checker already proves, the value of a constant, the number of items in a list, or that a removed thing is still gone.

## Validation

- pnpm check
- pnpm lint
- For a change to what a visitor sees, loads, or clicks, also the `verify` skill: `.claude/skills/verify/SKILL.md`

### Nits

Verification is not done while it has open nits. A nit is a finding that does not block the verdict, such as a stale version in a message or doc, a duplicate lockfile entry, or a leftover name. Address each one before you post the verdict:

1. Fix the nit on the PR's branch. Put all the nit fixes in one commit, separate from the change under review.
2. Rerun the checks that the fix touches, and push.
3. If a nit is outside the PR's scope, open an issue for it instead of fixing it.

The verdict comment lists each nit with its fix commit or its issue, and names the head that includes the fixes. If you are the independent verifier and the PR has an owner, send the nits to the owner. Recheck the head that the owner pushes before you post the verdict.

## Delivering changes

Every change reaches `main` through a GitHub pull request that a person reviews and merges.

Cloudflare deploys `main`, so a merge to `main` publishes the site. Work that must not go live in parts gets a feature branch, and its pull requests target that branch instead of `main`. One last pull request takes the feature branch to `main` when the work is complete. Sweet Tunes (#1) uses `feature/sweet-tunes`.

In the rules below, the base branch is the feature branch when the work has one, and `main` otherwise.

- Work on a branch in a worktree, never on `main` or a feature branch. Branch from the base branch on `origin`.
- Commit each verified unit on the branch. Do not commit to or push `main` or a feature branch, and do not merge a pull request unless asked.
- Push the branch and open one pull request against the base branch for each reviewable change. Open it ready for review, not as a draft, unless the work is unfinished.
- Before you open it, run the checks the change touches: the ones under Validation, and the `verify` skill when it applies. The description says what changed, what you ran and its result, and what you did not check.
- When the work has two or more pull requests that depend on each other, link all of them into one GitHub stack before you hand off. GitHub rebases the rest of a stack when a lower pull request merges, but it does not touch a pull request outside that stack, which then conflicts.
  1. Open each pull request with its description, based on the branch below it.
  2. Run `gh stack link --base <base branch> <bottom PR> ... <top PR>` with every pull request number, bottom first. Always give `--base`. Without it, the command moves the bottom pull request to `main`, and its merge publishes the whole feature branch. Give it numbers, not branch names, because it pushes branches and creates missing pull requests itself. `gh extension install github/gh-stack` installs the command.
  3. Find the stack's number with `gh api 'repos/{owner}/{repo}/pulls/<top PR>' --jq .stack.number`, and list its pull requests with `gh api 'repos/{owner}/{repo}/stacks/<stack>' --jq '[.pull_requests[].number] | join(" ")'`. Check that it holds every one, in order, and that `gh pr view <bottom PR> --json baseRefName --jq .baseRefName` prints the base branch. If the base is wrong, run `gh stack unstack <stack>`, link again, and repeat this step. GitHub refuses to change the base of a pull request in a stack. Name the stack in your final message.
  4. Add a later pull request to the same stack with `gh stack link <stack> <PR>`. The stack keeps its base, so this command needs no `--base`. Do not start a second one.
- Fix review comments on the same branch and push again.
- Force-pushing a pull request branch with a lease is fine, also while it is under review, such as after a rebase. Name the remote head you expect: `git push --force-with-lease=refs/heads/<branch>:<remote head> origin <branch>`. Never use a plain `--force`, and never force-push `main` or a feature branch.
- Do not deploy unless asked.
- When the work is complete, run `pnpm tidy` to free the disk that finished work holds. It removes the worktrees and branches of merged work, and it updates and closes the issues that the work finished. Report what it kept and why.
- After you push and open the pull request, leave your worktree with `ExitWorktree` and `action: "keep"`. That releases the session's lock on the worktree, so `pnpm tidy` can remove it once the pull request merges, without waiting for this session to end. To fix review comments later, enter it again with `EnterWorktree` and its `path`.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` at the repo root and ADRs in `docs/adr/`. See `docs/agents/domain.md`.
