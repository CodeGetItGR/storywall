---
name: preparing-a-release
description: Use when the user asks to release, ship to production, go live, prepare or open a release PR, or merge staging into main, for storywall and/or guestwall-be. Covers everything up to the release PRs being open and waiting for a person.
---

# Preparing a release

A release merges `staging` into `main` in **guestwall-be first, then storywall**. The rules are in CLAUDE.md ("Production releases") and in `C:\Users\User\IdeaProjects\event_social_media\CLAUDE.md`. This skill gives the order and the tools. It ends with both PRs open and a person testing. After the merge, use `finishing-a-release`.

## Steps

1. **Scope.** Run `node .claude/skills/preparing-a-release/scripts/release-scope.mjs`. It reads GitHub directly, so local refs don't matter. You get, for both repos:
   - the release commit;
   - every merged PR whose merge commit is in `main...staging` (stacked PRs included);
   - the backend's new Flyway migrations;
   - the Jira keys (`*` = the key appears only in a branch name, so check it in Jira);
   - hotfixes on `main` that `staging` lacks;
   - open PRs that are left out.

   Don't rebuild this by hand or by merge date.
2. **Ask the owner, in one popup.**
   - **Flags:** which flip? Run `grep -rn "LAUNCHED = " lib` and check `launched` in `lib/occasions/occasions.ts`.
   - **Work that should wait without a flag:** search MEMORY.md for each epic and key in scope, e.g. "released as one" or "after the designer".
   - **Prerequisites:** anything that must land first, such as a privacy policy version.
   - **Open PRs:** should any wait for this release?
   - **Gaps:** staging checks still open in those memory notes. Which are acceptable?
3. **Freeze** the two commits and tell the owner that nothing merges into `staging` until the PRs are open.
   - Re-scope at the frozen commits: `--head CodeGetItGR/storywall=<sha> --head CodeGetItGR/guestwall-be=<sha>`.
   - If `staging` moves anyway, list the new PRs and test them as well (the way #392 was handled in the 2026-11-21 release).
4. **Checks on the frozen commits.** Any failure gets fixed in a normal PR into `staging`, then you start again from step 1.
   - **storywall:** `tsc --noEmit`, `eslint .`, `vitest run`, `next build`.
     - Vercel's build of that commit counts: `gh api repos/CodeGetItGR/storywall/commits/<sha>/status`.
     - A local production-settings build needs `MEDIA_IMAGE_HOSTS=storywall.gr VERCEL_ENV=production NEXT_PUBLIC_APP_ENV=production NEXT_PUBLIC_API_BASE_URL=https://api.storywall.gr NEXT_PUBLIC_SITE_URL=https://www.storywall.gr`, plus `NODE_OPTIONS=--max-old-space-size=9000` (it runs out of memory at the default heap) and `--webpack` when `node_modules` is a junction.
     - If a save-my-date editor test times out, rerun that file alone once. If it passes alone, say so in **Checks**. If not, it's a real failure.
   - **Backend:** `./gradlew test` and `./gradlew build`, in a backend worktree at its frozen commit.
5. **Test cases.** Write one row per change (steps and expected result) before running anything. Then run each one on https://staging.storywall.gr:
   - Use **M = 390px** and **D = 1280px**, set with `resize_window`.
   - Backend changes are also checked against https://api.staging.storywall.gr.
   - The staging admin login is the owner's live account. The owner signs in in the browser pane; never ask for it or type it.
   - Something hidden on production can't be checked there. Say so, and name the test that covers its flag.
   - A failed case stops the release: fix it on `staging`, then return to step 3.
6. **Backend release PR first.** Base `main`, head `staging`, with the sections from its own CLAUDE.md. **Migrations** lists step 1's Flyway files, with one line each. For vendors, its CLAUDE.md says συντελεστής, but the word in use is now **επαγγελματίας**.
7. **storywall release PR.** Fill in [pr-template.md](pr-template.md). In **Deploy**, link the backend PR and state the order.
8. **Stop.** Send the owner the links, what stays hidden, and what wasn't checked.
   - No visual check runs on PRs into `main`, so don't wait for one.
   - Never tick **How to test** yourself, unless the owner tells you to in chat for that PR.
   - Never merge.

## Writing the PR

- **Title:** `Release YYYY-MM-DD: <3–5 highlights people will see on production>`.
  - The date is the day you open the PR (Athens time). The tag later uses the day it goes live; that's a different date and a different skill.
  - Hidden features don't go in the title.
- **Jira keys:** name only keys this release ships. Naming a key in a PR body moves that ticket to In Review. Put an epic's key in a heading only when this release finishes the epic.
- **Release notes:** every storywall PR in the scope, as lines like `- #123 KAN-45: title`, under bold headings named in plain words.
  - Docs, tests and tooling PRs go under one heading such as "Tracking, SEO and tooling".
  - A PR that `main` already has as a hotfix stays in, with "(already on production as #N)".
  - Backend PRs appear as `be#N` in Test cases and Deploy.
- **What's new / Τι αλλάζει:** only what a host, guest or vendor will notice. Features still hidden on production go in the Summary, not here. Use the app's own Greek words: διοργανωτής, επαγγελματίας, συνεργάτης (= partner).
- **How to test:** ask the owner which staging account people should use. Name it, never its password.

## Common mistakes

| Mistake | Instead |
|---|---|
| Building the PR list with `merged:>date` or from stale local refs | `release-scope.mjs` |
| Testing phones at 375px | 390px, as in the previous release's table |
| Waiting for the visual check on the release PR | It doesn't run for PRs into `main` |
| Listing backend PRs in storywall's Release notes | Put them in the backend PR; reference them as be#N |
| Merging fixes into `staging` while testing, without retesting | Freeze, or test the difference |
| Moving a `*` key (branch name only) without checking it | It may be an epic with unfinished children |
