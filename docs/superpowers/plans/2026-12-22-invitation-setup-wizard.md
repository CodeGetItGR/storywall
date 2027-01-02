# Setup wizard for weddings: build plan

> Executed in the session that wrote it, task by task, test first (superpowers:executing-plans). Interfaces and test cases are fixed here; the code is in the commits.

**Goal:** a five-step wizard over the feed that fills in a new wedding invitation, as in [the spec](../specs/2026-12-22-invitation-setup-wizard-design.md).

**Architecture:** pure rules in `lib/invitationSetup/` (per-type data, opening, event values, layout edits). One hook holds the draft (event values + the invitation document in the editor's store) and its saves. Components only draw. The picture is `useFeedTop` over the draft.

**Tech stack:** React, TanStack Query, the invitation editor store (Zustand + Immer), next-intl, Tailwind, Vitest, Storybook.

**Base:** `origin/staging` 39044be9 + `claude/kan-345-wizard-theme-step` + the finished look's `cbfa46c1` (`accountHolder`), both merged before B in the agreed order.

## Files

| File | Holds |
|---|---|
| `lib/invitationSetup/config.ts` | step and extra ids, the list per event type |
| `lib/invitationSetup/opening.ts` | marker, own-device fallback, auto-open rule, `?setup=1` |
| `lib/invitationSetup/eventValues.ts` | names, date, places: read, PATCH bodies, the draft event for the picture |
| `lib/invitationSetup/extras.ts` | where each extra lives, ticked, tick/untick/finish, names in sections |
| `lib/invitationSetup/mergeLayout.ts` | the wizard's changes on top of a newer layout |
| `hooks/useInvitationSetup.ts` | open or not, on the feed |
| `hooks/useInvitationSetupDraft.ts` | the draft, snapshots, dirty |
| `hooks/useInvitationSetupSaves.ts` | each step's save |
| `hooks/useInvitationSetupWizard.ts` | step, extra, preview, bar actions, leaving |
| `hooks/useInvitationSetupPicture.ts` | what the stage draws |
| `hooks/useInvitationSetup{Cover,Texts,Photos,Gift}.ts` | one form's own work |
| `components/feed/setup/` | `LazyInvitationSetup`, `InvitationSetup`, `SetupShell`, `SetupBar`, `SetupProgress`, `SetupSheetBody` (fade and arrow), `SetupStage`, `SetupFields`, `SetupItemList`, `steps/*`, `extras/*`, `setupForms` |
| Changed | `FeedPageContent.tsx` (mount), `FeedEditBanner*` + `useFeedEditBanner` (second button), `messages/*.json` (`InvitationSetup`) |

## Tasks (each: failing test, code, green, commit)

1. **Config and opening.** Weddings only; other types null. Auto-open: new wedding, can edit, no marker, not waiting; never with a marker, an older event, a co-viewer. Marker keeps the map's other keys; `done` isn't downgraded; broken storage is safe. `?setup=1` read and removed, other params kept.
2. **Event values.** Titles: pair, not a pair, one name, none, round trip. PATCH holds only what changed; time zone with a first date; end moves with the start; emptied date sends nothing; `mapsUrl` only with a changed place. Reception: none, create (title, next day after midnight, order last), change, delete. Draft event: title, date, ceremony and reception sessions, none left when unticked.
3. **Extras.** Place per extra, modules hide tiles, wishlist takes the gift. Ticked rules. Tick shows, adds a deleted one before nothing else moves; finish hides only unticked extras. Names in sections: blank, starting copy, previous name; the host's own stays.
4. **Merge.** Changed section wins by id; others keep the newer copy; added sections go in; newer order and theme stay.
5. **Draft, saves, wizard hooks.** Next saves then moves; a failure stays with a message; Skip restores; Back in a form keeps typing; Close with unsaved typing asks; reception delete asks and waits for the save; one stale retry; finish marks `done`, close marks `closed`.
6. **Shell, bar, stage** with stories: every bar state, more-below arrow, preview, phone Back, focus.
7. **Steps** with stories: names; when and where (with and without reception, started event); photo (empty, uploading, set, error); text (list, own, loading, failed); extras grid; finish.
8. **Forms** with stories: reply-by, contact, couple, parents, sponsors, accommodation, dress code, story, gallery, FAQ.
9. **Gift form**, last: section and gift account, co-host.
10. **Mount and Overview button.** No other pop-up over the wizard; the button only for weddings that can be edited.
11. **Checks:** `vitest run`, `tsc --noEmit`, `eslint .`, stories, then the signed-in run at 390 and 1280.

After task 3, tell "Setup wizard for baptisms and other events" how to add a type.
