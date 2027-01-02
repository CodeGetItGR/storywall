# KAN-341: ready-made invitation texts in the feed editor

Hosts fill the feed's invitation text section from a list of ready-made texts for their event type, as in the old Save my date editor. Scope: the feed editor only (the standalone `/save-my-date/editor` is out, owner 2026-12-16).

## Decisions (owner, 2026-12-16/17)

| Question | Answer |
|---|---|
| Where it opens | A row at the top of the invitation text section's pencil sheet. Nothing new on the page itself. |
| Picking over existing text | Replaces at once, no question. Undo brings the old text back; nothing is stored until Save. |
| List on a phone | The sheet steps into a list; each row shows the whole text. Tap a row to use it. Back returns to the sheet. |
| What a row shows | The wording only. The admin's label stays admin-only. |
| No texts for the event type and language | The row is hidden. |
| Backend | A public read endpoint, like the theme and font catalogue. |

## Copy

New (approved 2026-12-17):

| Key | EN | EL |
|---|---|---|
| `FeedLayout.readyTexts.title` (sheet row and list title) | Ready-made texts | Έτοιμα κείμενα |
| `FeedLayout.readyTexts.loadFailed` | We couldn't load the texts. | Δεν ήταν δυνατή η φόρτωση των κειμένων. |

Reused as they are: `InvitationEditor.back` (Back / Πίσω), `Common.loading` (Loading… / Φόρτωση…), `InvitationEditor.retry` (Try again / Δοκιμάστε ξανά).

## Backend (guestwall-be, own PR into `staging`, merged first)

- `GET /api/invitation-texts?eventType=WEDDING&language=el` on `InvitationCatalogueController`, public in `SecurityConfig` like `/api/invitation-themes`.
- Returns `[{ id, body }]` in the admin's order (sort order, then label). No label.
- An unknown event type is a 400 (`InvitationEventTypes.require`); a language other than `el` or `en` is a 400.
- Repository: `findAllByEventTypeAndLanguageOrderBySortOrderAscLabelAsc`.
- Tests: controller test (public access, filter, order, 400s).

## Frontend

- `endpoints.invitationTexts(eventType, language)`.
- `hooks/useInvitationReadyTexts.ts`: `invitationReadyTextKeys.list(eventType, language)`, `staleTime` 5 min, enabled only while the invitation text section's sheet is open and the event type is known. Language = the app locale (the feed editor writes in it), `el` or `en`.
- No server prefetch: the list is needed only after the host opens one section's pencil, not to draw the page.
- `lib/invitation/readyTexts.ts`: `setInvitationText(sectionId, body)` Immer recipe; `readyTextLanguage(locale)`.
- `hooks/useFeedReadyTexts.ts`: the list's state for the open sheet: whether the row shows (texts loaded and not empty), the list view open or not, `pick(text)` = one `store.edit` with no merge key, so each pick is its own undo step. After a pick the list stays open with the picked text marked, so the host can try another; the section above updates live.
- `components/feed/edit/FeedReadyTextsRow.tsx` (the row), `FeedReadyTextsList.tsx` (back, loading, error with Try again, the rows). `FeedBlockSheet` shows the list in place of its body while it is open; the sheet's title stays the section's name on desktop and phone, the list carries its own heading.
- The current text's row is marked (check icon, `aria-pressed`).
- Demo: the demo feed has no edit mode (no feed layout handlers), so no mock is needed; checked before landing.

## Tests

- Unit: `setInvitationText`, `readyTextLanguage`.
- Hook: `useFeedReadyTexts` (row hidden when empty or loading, pick edits the store, undo restores).
- Component: `FeedBlockSheet` with the invitation section (row shows, opens list, pick, back, error + retry).
- Stories with `visual-*` tags on each story: the list (phone and desktop), loading, error.
