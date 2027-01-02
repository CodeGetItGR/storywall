---
name: checking-signed-in-ui-locally
description: Use when checking a signed-in storywall screen (host, guest, vendor or admin) on localhost; when local API calls fail with CORS, 401 or land on /event-not-found; when :3000 or :8080 is taken by another session; or when a branch needs a newer local backend or Flyway migration.
---

# Checking signed-in UI locally

The browser pane starts signed out, and the demo's mock worker doesn't run there. You sign in yourself with a seeded local account; don't hand the click-through back to the user. The scripts are in `.claude/skills/checking-signed-in-ui-locally/scripts/`.

## 1. See what's running

- `node <scripts>/port-owner.mjs` shows who holds the usual dev ports, plus the isolated stack's and the shim's. Never trust a port blind: on 2026-11-18 :8080 was another project, and every sign-in returned 401. Never stop a process you didn't start.
- The shared database's Flyway version: `docker exec storywall-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "select max(version::int) from flyway_schema_history where success"'`.
- Compare it with the newest migration the branch needs, e.g. on backend `staging`: `gh api "repos/CodeGetItGR/guestwall-be/contents/src/main/resources/db/migration?ref=staging" --jq '.[].name' | sort -V | tail -1`.

## 2. Pick a stack

| Situation | Stack |
|---|---|
| :8080 is the Storywall backend, the shared DB is at the branch's Flyway version, and :3000 is free | **Shared:** your worktree's dev server on :3000. The local backend allows CORS only from :3000. |
| The same, but :3000 is taken | **Shared + shim:** `node <scripts>/cors-shim.mjs --listen 8091 --target http://localhost:8080 --origin http://localhost:3000 --allow http://localhost:<port>`, then the dev server with `NEXT_PUBLIC_API_BASE_URL=http://localhost:8091` |
| No Storywall backend runs, the branch needs a newer backend or migration, or the shared accounts keep signing you out | **Isolated:** `node <scripts>/isolated-stack.mjs up [--backend <backend worktree>]`. It starts a throwaway Postgres and prints the backend and dev server commands. |

- Never apply a branch's migration to the shared `storywall-db`: other branches' backends then refuse to start.
- Run the backend from a worktree of `C:\Users\User\IdeaProjects\event_social_media` at the commit you need. Other sessions switch that main checkout's branch and share its `build/`, and you never check out there. Make one with `git -C C:/Users/User/IdeaProjects/event_social_media worktree add --detach <scratchpad>/be-check origin/staging`, or the backend PR's branch. Remove it afterwards.
  - Run it as one command with literal paths, never chained with `cd` or built from variables. A worktree-isolated session refuses those for another repo.
  - That sandbox also refuses sourcing the backend's `.env`. If the backend command is refused, ask the user to run it, or switch to a session without that isolation.
- `isolated-stack.mjs` refuses ports that are taken, and it says which branch the backend is on.

## 3. Start and open

- Run the backend and dev server in the background from the commands above: `NEXT_PUBLIC_API_BASE_URL=<api> npx next dev --webpack -p <port>`.
- Wait for both with a Monitor until-loop on `curl`: the backend is ready when `/api/config` answers 200, after about a minute.
- `preview_start {url: "http://localhost:<port>/"}`. Never `{name}`: it has broken other sessions' :3000.
- The pane starts at 0×0. Use `resize_window` with 390×844 for phones and 1280×800 for desktop. End with `preset: "desktop"`.

## 4. Sign in

- **Accounts** are in the backend's `src/main/java/event_social_media/config/DevDataSeeder.java`:
  - admin@test.local (admin) and alice@ (host, PLUS);
  - bob@, carol@ and erin@ (guests), with carol hosting no events;
  - frank@ (unverified) and grace@ (suspended).
- **Sign in** at `/login`.
- **Password:** read `SEED_PASSWORD` from that file when you type it. Never write it in chat, a file or a commit.
- **On the shared DB:**
  - Before signing in by hand, claim an account: `coord claim account --role guest|host|admin --why "..."` (see `coordinating-sessions`). It picks one no other session holds. `--login` sign-ins are claimed for you.
  - Other sessions use the same accounts, and the one-session rule signs you out with a 401 mid-run. A 401 you can't explain is that, not your change: rerun the page alone, or switch to the isolated stack.
  - dave's password no longer matches the seed.
  - admin's password is the user's to give: ask in a popup.
- Close the "my role" sheet if it appears on the event feed.
- A fresh local sign-up can be verified by setting `users.email_verified_at = now()` for that one user.

## 5. Clean up

- Stop your dev server, shim and backend.
- On Windows a stopped task can keep running. Find leftovers with `port-owner.mjs <your ports>`: the backend's java runs from the backend path, not your worktree. End only your own processes, and delete a stale `.next/dev/lock`.
- `node <scripts>/isolated-stack.mjs down --db-port <port>`, then remove the backend worktree you made.
- `git checkout -- AGENTS.md`.

Full-page screenshots, iPhone/WebKit and Android go to `reproducing-in-real-browsers`.

## Common mistakes

| Mistake | Instead |
|---|---|
| CORS errors or `/event-not-found` on a dev server that isn't on :3000 | The shim, or the isolated stack |
| Running a newer backend against the shared DB | The isolated stack |
| Asking the user to click through the check | Sign in yourself with a seeded account |
| Pasting the seed password in chat | Read it from the file when you type it |
| Treating a mid-run 401 as a regression | Another session took the account; rerun or isolate |
| Leaving the dev server, backend or container running | Step 5 |
