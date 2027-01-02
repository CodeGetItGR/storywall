---
name: starting-work-in-a-worktree
description: Use when a session starts in a storywall worktree, before the first edit; when a worktree has no node_modules or .env.local; when code the user names is missing from the worktree; or when tests in a worktree fail on a package version (e.g. zod).
---

# Starting work in a worktree

Worktrees under `.claude/worktrees/` share git refs with the main checkout. They start without `node_modules` and `.env.local`, and they must be based on the latest `origin/staging`.

## Steps

1. **Set up:** from the worktree root, `node .claude/skills/starting-work-in-a-worktree/scripts/setup-worktree.mjs --name kan-12-short-slug`. Leave out `--name` when there is no ticket. The script reports and fixes:
   - **Base:** whether the branch has everything on `origin/staging`.
     - Behind, with nothing of its own: rerun with `--reset-to-staging`.
     - Behind, with its own commits or changes: ask before merging or resetting.
   - **Branch:** `--name` renames it to `claude/<name>`, so the Jira key is in the branch name.
   - **node_modules:** links to the checkout whose *installed* packages match this lockfile exactly. Matching lockfiles aren't enough: the main checkout's `node_modules` lagged its own lockfile (zod 3 vs 4).
     - "No exact match": ask in a popup whether to link the closest one anyway (`--link <dir>`) or run `npm ci` here.
   - **.env.local:** copied from the main checkout.
2. **Code the user names isn't here?** Look in `git log origin/staging` and in the main checkout's `git status` and `git diff`, because the user's "recent" work may be uncommitted there. Then ask.
3. **Ticket:** read it in Jira (KAN) before planning.

## While you work

- **Main checkout:** never check out, merge, reset or stash there. Other sessions switch its branch between your commands.
- **Dev server:**
  - Run `npx next dev --webpack -p <port>`. Turbopack rejects the `node_modules` link.
  - Never `npm run dev`: it deletes `.next` first.
  - Never `preview_start {name}`; open the server with `preview_start {url}`.
  - Signed-in screens: `checking-signed-in-ui-locally`.
  - The hooks claim your port when the server starts. If a "Coordination:" line says it's held, stop only your own server and use the free port it names.
- **Before committing:**
  - `git checkout -- AGENTS.md`, because `next dev` appends a block to it.
  - Stage files by name, never `git add -A`.

## Common mistakes

| Mistake | Instead |
|---|---|
| Editing on a branch cut from `main` | The script checks the base; reset a clean branch to `origin/staging` |
| Linking `node_modules` to the main checkout by habit | Link only where installed versions match; the script picks it |
| Running `npm ci` without asking | Ask first; a link is usually available |
| `npm run dev` or `preview_start {name}` | `npx next dev --webpack -p <port>`, `preview_start {url}` |
| Committing the `AGENTS.md` block | `git checkout -- AGENTS.md` |
