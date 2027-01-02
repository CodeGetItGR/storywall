# RSVP form on the invitation

Piece C of [the ready invitation design](2026-12-22-ready-invitation-design.md). Decided with the owner in popups, 2026-12-22.

## What changes

The RSVP section of an invitation draws the full form in the theme's colours, in place of the strip ("Θα παραστείτε; Ναι / Όχι").

| Who | Sees |
|---|---|
| Signed-in guest, not replied | The form, without name, phone and email |
| Signed-in guest, replied | Their answer and "Change my answer", which opens the form filled in |
| Signed-out guest, not replied | The form with name, phone and email, in the page (no sheet) |
| Signed-out guest, replied from this browser | Their answer, no change button (the backend never changes a reply made without an account) |
| Any guest, reply-by date passed, not replied | The existing "no longer accepting replies" line |
| Any guest, reply-by date passed, replied | Their answer, no change button |
| Host or co-host | The form with its button off and a short note under it; the closed line after the date |
| Host in edit mode | The same, taking no taps. The eye's preview shows it without the note |
| Admin's theme feed | The form, taking no taps |
| Vendor | Nothing, as today |

- **All events with Save my date**, older ones too. Events without it keep the strip exactly as it is, signed in and signed out.
- The section still leaves the page after the event, and still shows only while the RSVP module is on.
- The phone bar's RSVP button keeps opening the RSVP page. The guest's answer from there shows on the invitation too.

## Rules

- Replies use today's calls: signed in `POST` / `PATCH /api/rsvps` and `POST /api/rsvp-session-responses`, signed out the join link's reply. No backend change.
- A signed-in guest's new reply starts at 1 adult and 0 children, as on the RSVP page. The signed-out form keeps the original's 2 and 1.
- If the reply is saved but a session answer isn't, the form stays open with the error, and sending again updates the same reply.
- Signed out, the browser keeps only the answer: yes or no, the counts and the session answers. Never the name, phone, email or note.
- The section follows the theme through the invitation's own CSS variables: title font, text colour, button colours. Fields are see-through with a thin line in the text's colour. Where the theme's background isn't drawn behind it, it sits on white.

## Wording

Everything comes from texts already in the app, except these two, approved by the owner 2026-12-22:

| EL | EN |
|---|---|
| Αλλαγή απάντησης | Change my answer |
| Μόνο οι καλεσμένοι μπορούν να απαντήσουν. | Only guests can reply. |

## Not here

Section backgrounds (piece A), the reply-by date in the wizard (piece B), the phone bar's button.
