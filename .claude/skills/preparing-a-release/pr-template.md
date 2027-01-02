# storywall release PR template

Base `main`, head `staging`. Model: CodeGetItGR/storywall#393. Replace every `<…>`. Keep the sections in this order.

```markdown
## Summary
<One or two sentences: what this release brings. Name anything shipped but still hidden on production and its flag.> Released commit: `<sha8>`.

## Release notes
**<Area>**
- #<n> <KAN-x>: <PR title>

**<Area>**
- #<n> <PR title>

## What's new / Τι αλλάζει
**English**
- <One short line per change a host, guest or vendor will notice. No PR numbers, file names or technical terms.>

**Ελληνικά**
- <The same lines in Greek, using the app's own words (διοργανωτής, επαγγελματίας).>

## Deploy
1. **Backend first:** [CodeGetItGR/guestwall-be#<n>](https://github.com/CodeGetItGR/guestwall-be/pull/<n>) (migrations V<a> to V<b>). Merge this PR only once that release is live on production.
2. Env vars: <name and where, or "nothing new">.
3. Flags: <which `*_LAUNCHED` change, or "nothing to change">.
4. Manual steps: <or "nothing">.

## Test cases
Run on https://staging.storywall.gr on <YYYY-MM-DD> with backend `<be sha8>`, frontend `<sha8>`, in <the staging browser pane / headless Chrome>.

| ID | Covers | Steps | Expected | Result (M = 390px, D = 1280px) |
|---|---|---|---|---|
| A1 | #<n>, be#<n> | <what to do> | <what should happen> | M: pass<br>D: pass |
| A2 | #<n> | <hidden on production> | <…> | M: n/a<br>D: n/a (hidden on production; covered by `<test file>` "<test name>") |

## How to test / Πώς να το ελέγξετε
**English**

Use <test account name> on https://staging.storywall.gr. Never put a password here.

**<Change>**
- [ ] 1. Open <page>. Tap <button>. You should see <result>.

If something looks wrong, leave a comment on this PR with a screenshot and the step number.

**Ελληνικά**

**<Αλλαγή>**
- [ ] 1. Ανοίξτε <σελίδα>. Πατήστε <κουμπί>. Θα δείτε <αποτέλεσμα>.

Αν κάτι δεν φαίνεται σωστό, αφήστε σχόλιο σε αυτό το PR με στιγμιότυπο οθόνης και τον αριθμό του βήματος.

## Checks
Tested commit `<sha8>`:
- `tsc --noEmit`: clean
- `eslint .`: clean
- `vitest run`: <n> passed
- `next build`: <Vercel build of `<sha8>` succeeded / local production build clean>

## After deploying
- [ ] https://www.storywall.gr opens; <the main change> works there.
- [ ] Production's main stylesheet matches staging's (`node .claude/skills/finishing-a-release/scripts/compare-css.mjs`).
- [ ] <one line per change that can be checked on production>

🤖 Generated with [Claude Code](https://claude.com/claude-code)
```
