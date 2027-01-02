# KAN-339: a tour in the feed editor, with a photos step

Date: 2026-12-17. Ticket: KAN-339 (epic KAN-60). PR: #501, reworked.

## Why

The owner moved KAN-339 from the standalone Save my date editor to the feed editor: "The standalone save my date product isn't our focus here. We're only focusing on the save my date invitation section in the feed and the feed editor itself."

The feed editor (the host's event feed in edit mode, `components/feed/edit/*`) has no tour yet. This adds one, and its photos step lists the photo tools the feed editor really has.

## Decisions (owner, 2026-12-16/17)

- The photos step #501 added to the standalone editor's tour is reverted. The standalone tour stays as it is on `staging`.
- The feed tour opens by itself the first time a host opens edit mode on this browser, about 1 s after edit mode draws. After that only the "?" opens it.
- The "?" sits in edit mode's row under the cover, next to the eye: Themes · eye · ? on the left, Cancel · Save on the right. It is a round icon button the size of the eye, labelled «Ξενάγηση» / "Editor tour" (existing `InvitationEditor.tour.help`).
- Hosts only: no tour and no "?" when an admin edits a theme's feed version (scope `theme`).

## Steps

In this order. A step whose part isn't on the page is left out, and the counter ("3 / 7") counts only the steps shown.

| Step | Lights up | Shown when | Title | Body |
|---|---|---|---|---|
| welcome | nothing (card in the middle) | always | `tour.welcomeTitle` (reused) | **new** `FeedEditor.tour.welcomeBody` |
| text | the first Save my date text (`[data-smd-text]`) | the page has one | `tour.textTitle` (reused) | **new** `FeedEditor.tour.textBody` |
| add | a "+ Add section" row between blocks | the page has one | `tour.addTitle` (reused) | `tour.addBody` (reused) |
| sectionTools | nothing; lists eye · drag · ⌄ menu | always | `tour.sectionToolsTitle` (reused) | `tour.sectionToolsBody` (reused) |
| photos | nothing; lists the photo tools | the page has at least one photo tool | `tour.photosTitle` (reused) | `tour.photosBody` (reused) |
| themes | the Themes button | the button is there | `FeedEditor.themes` (reused) | **new** `FeedEditor.tour.themesBody` |
| preview | the eye | always | `InvitationEditor.preview` (reused) | **new** `FeedEditor.tour.previewBody` |
| save | the Save button | always | **new** `FeedEditor.tour.saveTitle` | **new** `FeedEditor.tour.saveBody` |

`tour.*` above is `InvitationEditor.tour.*`. The page scrolls to each lit part (the existing spotlight does this).

Section tools rows, with the existing labels: eye `sections.hide`, drag `sections.drag`, ⌄ `sections.options`. The feed's block settings sit inside the ⌄ menu, so there is no separate settings row.

### Photo rows

Each row only when the page has that tool, in this order, with existing labels:

| Row | Icon | Label | When |
|---|---|---|---|
| change | camera | `photos.change` | any photo place (a section's photo field, a frame with a frame chosen), or the cover's frame |
| delete | bin | `photos.gallery.delete` | a person's photo place (any photo field outside a Photo section), or a photo the host added |
| move | move arrows | `photos.move` | a frame with a frame chosen |
| zoomIn | plus | `photos.zoomIn` | a frame with a frame chosen |
| zoomOut | minus | `photos.zoomOut` | a frame with a frame chosen |
| addPhotos | image plus | `photos.gallery.add` | a gallery with no photos yet |

The feed editor has no size handle and no up/down move, so those rows from the standalone step are not here.

## Approved copy

| Key | Greek | English |
|---|---|---|
| `FeedEditor.tour.welcomeBody` | Πατήστε ό,τι θέλετε να αλλάξετε και επεξεργαστείτε το απευθείας στη σελίδα. | Tap anything you want to change and edit it right on the page. |
| `FeedEditor.tour.textBody` | Πατήστε ένα κείμενο για να το επεξεργαστείτε. | Tap a text to edit it. |
| `FeedEditor.tour.previewBody` | Με το μάτι βλέπετε τη σελίδα όπως θα τη δουν οι καλεσμένοι. | The eye shows the page as your guests will see it. |
| `FeedEditor.tour.themesBody` | Αλλάξτε την εμφάνιση όλης της σελίδας. | Change the look of the whole page. |
| `FeedEditor.tour.saveTitle` | Αποθηκεύστε τις αλλαγές | Save your changes |
| `FeedEditor.tour.saveBody` | Οι καλεσμένοι βλέπουν τις αλλαγές σας όταν πατήσετε Αποθήκευση. | Guests see your changes after you tap Save. |

The `photos.moveBand` text #501 added for the standalone step goes with the revert.

## Structure

Reuse, don't copy. The standalone tour's card, shade, spotlight, card placement and keyboard handling are shared.

- `hooks/useEditorTour.ts`: takes the step list and the "seen" key, defaulting to the standalone editor's, so its one caller is unchanged. It reads which steps to show when the tour starts, so parts drawn after edit mode opens count.
- `components/saveMyDate/editor/tour/EditorTourOverlay.tsx` (new): the shade, spotlight and card for one step, given its title, body and rows. `EditorTour` (standalone) and `FeedEditTour` both draw it.
- `lib/feedEditTour.ts` (new): the feed's steps, its "seen" key (`storywall:feed-edit-tour:seen:v1`), `feedTourPhotoTools()` and which steps are shown.
- `components/feed/edit/tour/FeedEditTour.tsx` (new): the feed tour, with its own step text and rows.
- `components/feed/edit/tour/FeedTourPhotoRows.tsx` and `FeedTourBlockToolRows.tsx` (new): the rows, drawn with the existing `EditorTourToolRow`.
- `FeedEditRow`: an optional `onTour`. The "?" is drawn only when it is set.
- `FeedEditTop`: runs the tour (not when scope is `theme`), passes `onTour` to the row and draws `FeedEditTour`. Kept to a few lines, because #502 edits this file too.
- Tour marks (`data-editor-tour`): `feedAdd` on the add-between button, and `themes`, `preview` and `save` on the row's buttons.
- `lib/invitation/photoSlots.ts`: `hasPhotoField` (added in #501) stays, because the feed uses it.

## Tests

- `lib/feedEditTour.test.ts`: the photo tools for each kind of place, and which steps are shown.
- `hooks/useEditorTour.test.tsx`: a custom step list and "seen" key; steps chosen at start.
- `FeedEditTour.test.tsx`: each step's text and rows, the counter, Back/Next/Skip/Done.
- `FeedEditRow.test.tsx`: the "?" only with `onTour`, and it starts the tour.
- A `FeedEditTop` test: the tour opens by itself once, the "?" opens it again, and there is no tour in theme scope.
- Stories: the feed tour card for each step, at phone and desktop widths, plus the "?" in the edit row.
- The standalone tour's tests and stories are back to `staging`'s.

## Check

Signed in, in the feed editor, at 390×844 and 1280×800:
- an event whose page has a frame;
- an event with no photo tools;
- the "?" after the first run;
- in Greek, the edit row still fits at 360 px.
