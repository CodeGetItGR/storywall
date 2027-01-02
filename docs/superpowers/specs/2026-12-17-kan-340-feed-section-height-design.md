# KAN-340: section height in the feed editor

Hosts can make a Save my date block taller in the feed editor, as they could in the old editor. Scope: the feed editor and the invitation sections on the feed. The standalone `/save-my-date/editor` doesn't change.

## Owner decisions (2026-12-17)

| Question | Answer |
|---|---|
| Control | The old editor's grey drag bar on the block's bottom edge, on the right. Shown in edit mode at every width. Arrow keys work on it (1 px, 10 px with Shift). |
| Guests | Every Save my date block on the feed shows its saved height, for guests, signed-out visitors and the editor's eye preview. |
| Reset | Double-tap or double-click the bar, or press Home on it. Undo brings the last height back. |
| Limits | The old editor's: never below the content + 40 px, with at least 20 px above and below it; a photo block never below 150 px; nothing above 3000 px. The extra space is split evenly above and below the content. |

## Copy

No new or changed text. The bar reuses the standalone editor's approved strings:

- `InvitationEditor.handles.sectionHeight`: EN "Drag to change the height. Double-tap to reset." / EL «Σύρετε για αλλαγή ύψους. Διπλό πάτημα για επαναφορά.» (label, tooltip, aria-label)
- `InvitationEditor.handles.pixels`: "{value} px" (aria-valuetext)

## Which blocks get the bar

Every block the feed draws through its `invitation` part while the Save my date look is on: the Save my date sections. Not the cover, Feed mode sections, RSVP, module cards or the footer. Hidden blocks keep their bar.

## Guests see the height

- `RenderContext` gets `savedHeights?: boolean`. `sectionShell` applies `minHeight` and `paddingY` when the type is in `KEEPS_SAVED_HEIGHT`, or `ctx.savedHeights`, or `ctx.canvasTools?.savedHeights`.
- `useFeedTop` sets `savedHeights: true` on the feed's context, so the guest feed, the public feed, the edit view and the preview all draw it.
- Other renderers (the standalone published page, the admin's theme preview, the parity page) are unchanged.
- Sections given a height earlier in the standalone editor start showing it on the feed. The owner accepted this.

## Edit mode: the tools room

In edit mode a block's top padding grows to 72 px to make room for its tools (`lib/feedToolsRoom.ts`). Without care, the bar would measure that room and add it to the saved height: a photo would jump 72 px on the first drag.

- `feedToolsRoom(section)` returns `{ padding, extra }`:
  - `guestTop` = 0 for a photo block; otherwise `paddingY` when saved, else 56 (`--section-pad`).
  - `padding` = max(72, `guestTop`).
  - `extra` = `padding` − `guestTop`.
- `FeedEditInvitationSection` sets the top padding to `padding`. When a `minHeight` is saved on a non-photo block, it sets the section's min-height to `minHeight + extra`. The block is then exactly `extra` taller than guests see it, whatever its height.
- `useSectionHeightHandle` takes an optional `extraTop` (default 0). It subtracts it from the measured height, both where a drag starts and in the value read out.

## Code

- `lib/invitation/render.ts`: the `savedHeights` context flag and the rule above.
- `hooks/useFeedTop.ts`: `savedHeights: true`.
- `lib/feedToolsRoom.ts`: `feedToolsRoom` replaces `sectionToolsPadding`.
- `components/feed/edit/FeedEditInvitationSection.tsx`: padding and min-height from `feedToolsRoom`.
- `hooks/useSectionHeightHandle.ts`: `extraTop`.
- `components/saveMyDate/editor/handles/SectionHeightHandle.tsx`: takes `extraTop` and an optional `className` for its position.
- `components/feed/edit/FeedSectionHeightHandle.tsx` (new): the bar on a feed block, with `extraTop` from `feedToolsRoom`, on the block's bottom-right edge.
- `components/feed/edit/FeedEditBlock.tsx`: an optional `heightHandle` slot after the tools, in `FeedNative`.
- `components/feed/edit/FeedEditTop.tsx`: passes the bar for `invitation` blocks only.

Each drag is one edit of the feed's editor store (gesture merge key), so it is one undo step, held until Save like every other edit.

## Tests

- Unit: `feedToolsRoom` (photo, saved padding, default); `sectionShell` with `savedHeights` (text block keeps `minHeight`/`paddingY`; without it, a text block doesn't).
- Component: a feed invitation block in edit mode has the slider with the approved label. Dragging the slider writes `minHeight`/`paddingY` to the store, with the tools room taken off the measured height. A double tap resets. Undo restores. The guest render (no canvas tools) keeps the saved height. Module and Feed mode blocks have no bar.
- Storybook: `FeedSectionHeight.stories.tsx`, a feed block with a saved height and one without, in edit and guest views, with `visual-*` tags on each story.

## Out of scope

- The standalone editor and its published page.
- A visible reset button or a settings-sheet control.
