---
name: landing-a-pr-on-staging
description: Use when merging a storywall PR into staging, updating a PR branch with staging, deciding whether a PR can merge, or when its visual-regression check is red, pending or needs approval. Also when the user says "merge it", "get it in" or "merge into staging locally".
---

# Landing a PR on staging

Feature and fix PRs merge into `staging` with a plain merge commit. The rules are in CLAUDE.md ("Branching", "Visual check", "Jira tickets", "SEO"). Run the script in `.claude/skills/landing-a-pr-on-staging/scripts/` first.

## Steps

1. **Where it stands:** `node <scripts>/visual-status.mjs <pr>`. One call shows:
   - the worktree that has the PR's branch (folder names often differ from the branch);
   - how far behind `staging` the branch is;
   - the `visual-regression` state;
   - the report link, and who approved it for which head;
   - every capture, sorted into real changes, known noise and failed renders;
   - a verdict.
2. **Before merging:** if the PR needs a backend PR, that one merges into guestwall-be `staging` first.
3. **Update the branch if it's behind.** Do it in the worktree the script names. If there is none, make one with `starting-work-in-a-worktree`. **Never in the main checkout:** other sessions switch its branch between your commands.
   - `git fetch origin && git merge --no-edit origin/staging`
   - A conflict in `scripts/visual/report/dist/index.html` is resolved by running `npm run visual:page`, not by hand.
   - Message files: keep both sides' keys and change no wording (the text-consent rule).
   - A conflict in landing, for-business or occasion page text or metadata: stop and ask. That copy is off-limits.
   - If the PR removes keys, files or exports, grep for them on the updated branch.
   - If `package-lock.json` changed, check `node_modules` against it (`starting-work-in-a-worktree`) before the checks.
4. **Checks on the head you will merge**, even when the branch was already up to date: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`, `NODE_OPTIONS=--max-old-space-size=9000 npx next build`. The build runs out of memory at the default heap. Add `--webpack` to it when `node_modules` is a junction, because Turbopack rejects it. Vercel builds only `main` and `staging` (`vercel.json`), so nothing else builds the PR. If the PR adds or changes a route, check it against `docs/seo-guidelines.md`. Push only if you merged something.
5. **Visual check**, by the script's verdict:
   - **green:** go on.
   - **wait:** the check is still running on the current head. Don't merge on an older head's result.
   - **update first:** the branch is behind. The push replaces the report, so the owner reviews the new one.
   - **failed to render:** fix the story (`waitForOpen`, `findByRole`), or tag it `visual-skip` if it can't be made stable. This can't be approved.
   - **needs the owner:** send them the report link, say in one line what changed and whether it was intended, and wait. Only the owner ticks the box; you never do, because you share their GitHub login.
     - If every real capture is "new" and stories were moved or renamed, say so: a change to a live page can look like a pure addition.
   - **only known noise:** you may merge without asking. List those captures to the owner afterwards.
   - **approved, then staging moved:** after a clean update you may merge without waiting for the rerun. Clean means:
     - no conflicts, and no file changed on both sides;
     - `git diff --name-only <approved head> HEAD` (what the update brought in) lists no component, style, font or message file that the PR's stories render;
     - step 4 passed.

     Say which rerun you skipped. This never applies to a first approval.
6. **Merge:** `gh pr merge <pr> --merge --match-head-commit <head sha>`. Never `--admin`, `--squash` or `--auto`.
   - `staging` isn't protected, so a red check doesn't block the merge. Nothing stops you, so the rule has to.
   - "Just get it in" or "the checks take ages" is not an approval. Ask in a popup: "Tick the box (link)" or "Merge #N with its visual check red". Only a clear yes for that PR counts. Then do a plain merge and add a PR comment quoting the owner's words.
7. **After:** confirm with `gh pr view <pr> --json state,mergeCommit`. The ticket stays **In Review**; merging into `staging` doesn't make it Done.

## "Merge into staging locally"

This means: update the local `staging` ref and do **not** push.
- Build the merge commit in your worktree.
- If the main checkout is on `staging`: `[ "$(git -C <main> symbolic-ref --short HEAD)" = staging ] && git -C <main> merge --ff-only <sha>`
- Otherwise: `git fetch . <sha>:staging`, run from your worktree. Refs are shared, and this refuses anything but a fast-forward.
- Ask before pushing.

## Common mistakes

| Mistake | Instead |
|---|---|
| "The visual check takes ages, just get it in" read as approval | Red means captures nobody approved. Send the link, or ask in a popup. |
| Sending the owner a report for a branch that is far behind | Update first; the rerun's report is the one to approve |
| Merging on a result for an older head | The script flags it; wait for the current head |
| Updating the branch in the main checkout | The PR's worktree, or a new one |
| Skipping `next build` because CI is green | No CI builds PR branches; run it |
| Naming other tickets' keys in the PR body | Name only the PR's own key; naming one moves it to In Review |
