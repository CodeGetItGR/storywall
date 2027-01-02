# Feed edit bar: implementation plan

Spec: `docs/superpowers/specs/2026-12-21-feed-edit-bar-design.md`. Executed inline, tests with each task.

1. **Every section.** `lib/feedStarterSections.ts`: `EVERY_SECTION_SINCE`, `everySection(event, text)`; `starterSections` returns it for new events. `useFeedStart` / `useFeedLayout`: `forEditing`. `useFeedEditSession`: `unsent` (Save sends the full set, Cancel doesn't ask). `feedLayoutDrawsModule` takes the start, for the server prefetch.
2. **Selection.** `hooks/useFeedBlockSelection.ts`; `FeedEditBlock` selects on tap and focus, draws dashed lines; `FeedBlockTools` draws ✕, eye, drag when selected. Delete `FeedBlockMenu`, `useFeedOpenMenu`, `lib/feedBlockMenu`.
3. **Bar and top row.** `components/feed/edit/FeedEditBar.tsx`, `hooks/useElementSpan.ts`; `FeedEditHistory` only while typing; `FeedEditRow` sticky with the switch; `useFeedEditSession.leaveFor`; page room for the bar.
4. **+ sheet.** Add at the selection, scroll and select; delete `FeedAddBetween` and the frame's `between` / `editRow`. Tour texts and rows.
5. **Checks.** vitest, `tsc --noEmit`, eslint, Storybook at phone and desktop widths.
