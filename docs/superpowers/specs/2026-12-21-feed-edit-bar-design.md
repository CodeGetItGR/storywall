# Feed edit mode: one editing bar, every section by default

Date: 2026-12-21. Approved by the owner the same day (mockup and pop-up answers). No Jira ticket yet.

## Top row
- Sticky at the top of the page while editing: Save, Cancel, "?", preview eye on the left; the Invitation | Social Feed switch on the right.
- Narrow phones show Cancel as its ✕. Picking Social Feed with unsaved changes asks first, like Cancel.

## Editing bar
- Replaces the normal phone bar while editing, and is the same on desktop, centred on the feed column: ⚙ · Themes · + · undo · redo. Icons only.
- ⚙ opens the selected section's settings. Off with nothing selected, or on a section with nothing to set (a tool's block).
- Away during preview and while typing on a phone; undo and redo then float above the text toolbar, as before.
- An admin's theme feed (KAN-280) has the same bar without Themes, and no switch.

## Sections
- A tap (or keyboard focus) selects a section: dashed lines above and below, ✕ and eye left, drag right, height bar on its bottom edge.
- Other sections show no buttons, only their Hidden / Members only labels.
- ✕ asks first. The cover can be selected for ⚙, never removed, hidden or moved.
- With a settings sheet open, selecting another section moves the sheet to it, or closes it when there is nothing to set.
- Gone: the ⌄ menu, the section's name, the "+ Add section" rows.

## + sheet
- Same look. A new section goes after the selected one (first, when the cover is selected), at the end with none selected; the page scrolls to it and selects it.
- Space and Link button show only while a section that takes them is selected.
- Re-adding a removed section starts it fresh.

## Every section by default (Save my date events)
The event type's Add list (lib/feedAddList) without Photo and Blank, then a block for each tool the event has, RSVP last.

| Event | Rule |
|---|---|
| Created from `EVERY_SECTION_SINCE` | Has them from the start |
| Older, layout never saved | Guests keep today's page. Edit mode opens on the full set; Save publishes it even with no other change; Cancel doesn't ask |
| Layout saved | Unchanged; missing sections are under + |

- Guests see only sections with content (today's rule). Dress code comes ready-made, so it shows.
- A photo prompt or theme saved outside edit mode counts as a saved layout.
- `EVERY_SECTION_SINCE` must be moved to the release day in the release.

## Copy (approved)
| Key | Greek | English |
|---|---|---|
| `FeedEditor.bar` | Εργαλεία επεξεργασίας | Editing tools |
| `FeedEditor.tour.addBody` | Με το + προσθέτετε ενότητα μετά από αυτή που επιλέξατε. | Use + to add a section after the one you selected. |
| `FeedEditor.tour.sectionToolsBody` | Πατήστε μια ενότητα για να δείτε τα εργαλεία της. | Tap a section to see its tools. |

The standalone Save my date editor keeps its own wording. No backend change.
