---
name: finishing-a-release
description: Use when a storywall or guestwall-be release PR (staging into main) has been approved, is being merged, or has just gone live, and for the follow-up after it: production checks, the GitHub Release and tag, the PR comment, and moving Jira tickets to Done.
---

# Finishing a release

The release PRs were opened with `preparing-a-release`. This skill covers merging them and finishing up: from the person's sign-off to the tickets being Done. The rules are in CLAUDE.md ("Merging", "After deploying") and in guestwall-be's CLAUDE.md. Scripts are in `.claude/skills/finishing-a-release/scripts/`.

## Steps

1. **Ready to merge?** Both PRs need to be approved, have every **How to test** box ticked by a person, and have clean checks:
   - `gh pr view <n> --json reviewDecision,statusCheckRollup`
   - `gh pr view <n> --json body -q .body | grep -c -- '- \[ \]'` (unticked boxes; must be 0)

   If anything is missing, say what, and stop.
2. **Merge only when the owner asks.** Merge guestwall-be first and wait until Railway's production deploy is live; it took about 160 s last time. Then merge storywall. Never use `--admin`.
3. **Live?** Check `gh api repos/CodeGetItGR/storywall/commits/<merge sha>/status`, where Vercel should be `success`. Then run `node <scripts>/compare-css.mjs`.
   - If production and staging CSS differ while the code is the same, Vercel used a stale build cache.
   - Ask the owner to redeploy production with "Use existing Build Cache" unticked, then run the comparison again.
4. **After deploying checks** on https://www.storywall.gr:
   - Run each check yourself. Anything that needs the owner's account is done by the owner.
   - Tick an **After deploying** box only when you ran the check, or the owner said it passed.
   - If a check fails, report it at once and stop.
5. **Tag:** `node <scripts>/release-tag.mjs`. It uses the Athens date the release went live (`.2`/`.3` for a second release that day), and it's the same tag in both repos. The date in the PR title can differ, and that's fine.
6. **GitHub Release**, in each repo that released:
   - `node <scripts>/release-notes.mjs [--repo CodeGetItGR/guestwall-be] --pr <n> --out <scratchpad>/notes.md`. It copies What's new, Release notes and Migrations as they are, then adds "Release PR: <url>".
   - `gh release create <tag> -R <repo> --target <merge sha> --title "<PR title>" --notes-file <scratchpad>/notes.md`
   - Comment on the release PR: `Released: <release url>`. Add one more line if something unusual happened, such as the stale cache.
7. **Jira:** move to Done every key that `release-notes.mjs` lists.
   - Skip keys it says still have open PRs, and epics whose children aren't all Done. Those stay In Review.
   - Tell the owner which keys stayed In Review and why.
8. **Wrap up:**
   - List the test data left on staging (throwaway events, `release-check-*` accounts). Deleting it needs the owner's admin sign-in.
   - Save one memory note for the release: PRs, merge commits, tag, tickets Done or left, and anything unusual.

## Common mistakes

| Mistake | Instead |
|---|---|
| Tagging with the date from the PR title | Use the Athens date it went live (`release-tag.mjs`) |
| Writing the Release notes by hand | `release-notes.mjs` copies the PR's sections as they are |
| Calling production done after Vercel says success | Run `compare-css.mjs`; the stale cache passed Vercel's check |
| Moving every In Review ticket to Done | Only keys in the Release notes, minus those with open PRs |
| Ticking How to test to unblock the merge | Those boxes are a person's sign-off |
