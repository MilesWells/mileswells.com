#!/usr/bin/env bash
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

is_in_main() {
  git merge-base --is-ancestor "$1" origin/main
}

is_in_main_as_a_rebase_or_squash() {
  local commits
  commits=$(git cherry origin/main "$1") && ! grep -q '^+' <<<"$commits"
}

has_merged_pull_request() {
  [[ $(gh pr list --state merged --head "$1" --json number --jq length 2>/dev/null || echo 0) -gt 0 ]]
}

is_finished() {
  is_in_main "$1" || is_in_main_as_a_rebase_or_squash "$1" || has_merged_pull_request "$1"
}

was_used_in_the_last_day() {
  [[ -n $(find "$(git -C "$1" rev-parse --absolute-git-dir)/logs/HEAD" -mmin -1440 2>/dev/null) ]]
}

process_start_ticks() {
  sed 's/.*) //' "/proc/$1/stat" 2>/dev/null | cut -d' ' -f20
}

CLEANED_BRANCHES=()

declare -A IN_WORKTREE
while IFS=$'\t' read -r path branch lock; do
  IN_WORKTREE[$branch]=1
  [[ $path == "$ROOT" || $path == "$HERE" || $path != "$ROOT/.claude/worktrees/"* ]] && continue
  if [[ $branch == "(detached)" ]]; then
    is_in_main "$(git -C "$path" rev-parse HEAD)" || continue
  else
    is_finished "$branch" || continue
  fi
  if ! has_merged_pull_request "$branch" && was_used_in_the_last_day "$path"; then
    echo "keep $path: no merged pull request and used in the last day"
    continue
  fi
  if [[ -n $(git -C "$path" status --porcelain) ]]; then
    echo "keep $path: uncommitted changes"
    continue
  fi
  if [[ -n $lock ]]; then
    if [[ ! $lock =~ ^claude\ session\ .*\(pid\ ([0-9]+)\ start\ ([0-9]+)\)$ ]]; then
      echo "keep $path: locked ($lock)"
      continue
    fi
    session_pid=${BASH_REMATCH[1]} session_start_ticks=${BASH_REMATCH[2]}
    if [[ $(process_start_ticks "$session_pid") == "$session_start_ticks" ]]; then
      echo "keep $path: in use by a running Claude session"
      continue
    fi
    run git worktree unlock "$path"
  fi
  echo "worktree $path"
  run git worktree remove "$path"
  if [[ $branch != "(detached)" ]]; then
    run git branch -D "$branch" >/dev/null
    CLEANED_BRANCHES+=("$branch")
  fi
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
  is_finished "$b" || continue
  echo "branch $b"
  run git branch -D "$b" >/dev/null
  CLEANED_BRANCHES+=("$b")
done

node scripts/tidy/update-issues.ts ${DRY:+--dry-run} -- "${CLEANED_BRANCHES[@]}"
