# Guest inquiry withdraw (KAN-20)

A guest who sent an inquiry to a partner can withdraw it in the app. This must ship with KAN-20, before release.

Decided with the owner on 2026-11-29.

## Decisions

| Topic | Decision |
|---|---|
| Where | The "Already sent" / "Έχει σταλεί" button on the vendor row and on the feed card becomes tappable. It opens the ask sheet in a read-only "sent" mode with a Withdraw action. No Profile list. |
| What withdraw does | The inquiry row is deleted. It disappears from the partner's My business list. Nothing is kept. |
| The email | The email the partner already got can't be recalled. The confirmation says so. |
| Ask again | Yes. After withdrawing, the button goes back to "Ask about my date" / "Κάνε ερώτηση", and the guest can send a new inquiry (the unique row is gone). |
| Privacy policy | One line changes, in a new policy version (see Copy). No notice, no re-acceptance. |

## Backend (guestwall-be)

- `GET /api/events/{eventId}/vendors/{vendorId}/inquiries/mine` and `GET /api/events/{eventId}/partner-branding/inquiries/mine`: the caller's own inquiry to that partner on that event (date, phone, email, note, sentAt), or 404. Rate limited like other reads.
- `DELETE` on the same two paths: deletes the caller's own inquiry. Idempotent: 204 whether or not a row existed. Only the guest who sent it can delete it; the partner and the host cannot.
- No new table or column. The existing `uq_guest_inquiries_once` constraint keeps "one at a time" and allows a new one after a delete.
- Log the withdraw (event id, collaborator id, guest id), no personal data.
- The event detail and vendor rows already return `InquiryStateDto(canAsk, sentAt)`; after a delete they return `open()` again with no change.
- Legal: a new policy folder dated the release day, a copy of the latest one with the one changed line in `en` and `el` privacy-policy.md, and `app.legal.policies.current-version` moved to it. `app.legal.terms.required-version` stays, so nobody is asked to accept again.
- Tests: service (own row deleted, someone else's untouched, ask again works after delete), controller (204, 401, rate limit), legal version test.

## Frontend (storywall)

- `AskDatesSheet` gets a `sent` mode: the existing title "Ask {name}" / "Ερώτηση προς {name}", the sent values under the existing labels (date, phone, email, note) as read-only text, and a Withdraw button. Data comes from a small hook that calls the `mine` endpoint when the sheet opens in that mode.
- Withdraw opens a confirmation modal (the app's standard destructive confirmation). On confirm: DELETE, then invalidate the event detail and vendor list queries so the button returns to "Ask about my date", and close the sheet.
- The "Already sent" button stops being disabled; it opens the sheet in `sent` mode. Same on the vendor row and the feed card.
- The partner's My business list needs no change: the row is gone on the next fetch.
- Demo: the vendor demo mocks the two new endpoints, or hides the sent state, so the demo doesn't break.
- Tests: sheet sent mode, withdraw confirm/cancel, hook invalidation; stories for the sent mode and the confirmation (visual-* tags on each story).

## Copy (approved 2026-11-29)

New keys under `Vendors.inquiry`:

| Key | English | Greek |
|---|---|---|
| `withdraw` | Withdraw | Απόσυρση |
| `withdrawing` | Withdrawing… | Απόσυρση… |
| `withdrawTitle` | Withdraw this inquiry? | Απόσυρση της ερώτησης; |
| `withdrawBody` | It's deleted from StoryWall. The email already sent can't be recalled. | Διαγράφεται από το StoryWall. Το email που έχει ήδη σταλεί δεν ανακαλείται. |
| `withdrawConfirm` | Withdraw | Απόσυρση |
| `keep` | Keep it | Να μείνει |

Privacy policy, retention section, the inquiries line:

- EN old: "deleted from StoryWall 12 months after you send them, or earlier if the StoryWall or your account is deleted for good."
- EN new: "deleted from StoryWall 12 months after you send them, or earlier if you withdraw it, or the StoryWall or your account is deleted for good."
- EL old: "…ή νωρίτερα αν διαγραφεί οριστικά το StoryWall ή ο λογαριασμός σου."
- EL new: "…ή νωρίτερα αν την αποσύρεις ή αν διαγραφεί οριστικά το StoryWall ή ο λογαριασμός σου."

The rest of the line ("This does not delete the email the partner received." / "Έτσι δεν διαγράφεται το email που έλαβε ο συνεργάτης.") stays.

No other wording changes.

## Order

Backend PR first (endpoints + legal), then the frontend PR. Both into `staging`, both named KAN-20. Release with the rest of KAN-20, backend first.

## Staging test

Guest sends, opens "Έχει σταλεί", sees the sent values, cancels (nothing changes), withdraws (button back to "Κάνε ερώτηση"; the partner's list no longer has it), sends again. At 375 and desktop. The new policy line in EN and EL.
