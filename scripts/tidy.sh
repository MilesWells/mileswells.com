#!/usr/bin/env bash
# Remove the worktrees and branches that finished work leaves behind. Run it when a task is done; it is safe to run at any time.
#
#   pnpm tidy            prune
#   pnpm tidy:dry-run    print what it would prune
#
# It removes:
#   - each worktree under .claude/worktrees whose branch is in origin/main or whose pull request is merged,
#     and that branch. It keeps a worktree with uncommitted changes, and one without a merged pull request
#     that was used in the last day, since a session may have just made it. It unlocks a worktree whose lock a Claude
#     session left behind once that session's process has exited, and keeps any other locked worktree.
#   - each other local branch, except main, that is in origin/main or whose pull request is merged.
# It never touches a branch with work that is not merged, or the worktree it runs in.
set -euo pipefail

DRY=
[[ ${1:-} == --dry-run ]] && DRY=1

cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
ROOT=$(git rev-parse --path-format=absolute --git-common-dir | xargs dirname)
HERE=$(git rev-parse --show-toplevel)

run() {
  if [[ -n $DRY ]]; then echo "would: $*"; else "$@"; fi
}

git fetch --prune --quiet origin

# A branch is finished when its tip is in origin/main, when origin/main has every commit of it in some form
# (a rebase or squash), or when GitHub merged its pull request.
finished() {
  local b=$1 commits
  git merge-base --is-ancestor "$b" origin/main && return 0
  # Not a pipe into grep -q: that exits at the first match, and the SIGPIPE it gives git cherry on a long list fails the
  # pipeline under pipefail, which would read as no unmerged commit.
  commits=$(git cherry origin/main "$b") && ! grep -q '^+' <<<"$commits" && return 0
  [[ $(gh pr list --state merged --head "$b" --json number --jq length 2>/dev/null || echo 0) -gt 0 ]]
}

declare -A IN_WORKTREE
while IFS=$'\t' read -r path branch lock; do
  IN_WORKTREE[$branch]=1
  [[ $path == "$ROOT" || $path == "$HERE" || $path != "$ROOT/.claude/worktrees/"* ]] && continue
  if [[ $branch == "(detached)" ]]; then
    git merge-base --is-ancestor "$(git -C "$path" rev-parse HEAD)" origin/main || continue
  else
    finished "$branch" || continue
  fi
  # A worktree another session just made from origin/main looks finished too, so leave one touched in the last day
  # unless its pull request merged.
  if [[ -z $(gh pr list --state merged --head "$branch" --json number --jq '.[]' 2>/dev/null) ]] &&
    [[ -n $(find "$(git -C "$path" rev-parse --absolute-git-dir)/logs/HEAD" -mmin -1440 2>/dev/null) ]]; then
    echo "keep $path: no merged pull request and used in the last day"
    continue
  fi
  if [[ -n $(git -C "$path" status --porcelain) ]]; then
    echo "keep $path: uncommitted changes"
    continue
  fi
  # Claude Code locks the worktree a session enters, with the reason "claude session <name> (pid <pid> start <ticks>)",
  # and leaves the lock when the session ends without removing it. Such a lock is stale once that process is gone.
  if [[ -n $lock ]]; then
    if [[ ! $lock =~ ^claude\ session\ .*\(pid\ ([0-9]+)\ start\ ([0-9]+)\)$ ]]; then
      echo "keep $path: locked ($lock)"
      continue
    fi
    if [[ $(sed 's/.*) //' "/proc/${BASH_REMATCH[1]}/stat" 2>/dev/null | cut -d' ' -f20) == "${BASH_REMATCH[2]}" ]]; then
      echo "keep $path: in use by a running Claude session"
      continue
    fi
    run git worktree unlock "$path"
  fi
  echo "worktree $path"
  run git worktree remove "$path"
  [[ $branch != "(detached)" ]] && run git branch -D "$branch" >/dev/null
  unset "IN_WORKTREE[$branch]"
done < <(git worktree list --porcelain | awk -v OFS='\t' '
  /^worktree / { path = substr($0, 10); branch = ""; lock = "" }
  /^branch /   { branch = substr($0, 19) }
  /^detached/  { branch = "(detached)" }
  /^locked/    { lock = length($0) > 7 ? substr($0, 8) : "no reason given" }
  /^$/         { if (branch != "") print path, branch, lock; branch = "" }
  END          { if (branch != "") print path, branch, lock }')
run git worktree prune

for b in $(git for-each-ref --format='%(refname:short)' refs/heads); do
  [[ $b == main || -n ${IN_WORKTREE[$b]:-} ]] && continue
  finished "$b" || continue
  echo "branch $b"
  run git branch -D "$b" >/dev/null
done
