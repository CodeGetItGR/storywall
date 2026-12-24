# Invitations that look ready from the start

Owner's request, 2026-12-21: a new invitation should look like the original Save my date project's ready-to-publish designs "right from the get go", and hosts should only fill in a few details. Design approved 2026-12-21; the wizard's look and flow agreed on a clickable preview, 2026-12-22.

This is the shared design. Each piece is built in its own session, branch and PR. A piece's own spec and plan go next to this file.

**No wording here is approved unless marked "existing".** Each session shows the owner its exact Greek and English texts in a popup and waits for a clear yes before adding them.

## Pieces and who owns which files

| Piece | Owns |
|---|---|
| A. Finished look | `lib/invitation/{render,samples,newSection,gallery,sections,sectionHints,labels}.ts`, `lib/feedStarterSections.ts`, `lib/feedAddList.ts`, `components/feed/layout/FeedModuleBlock.tsx`, how sections are drawn, the backend's `invitation-document.schema.json` |
| B. Setup wizard (weddings) | new `components/feed/setup/`, new `hooks/useInvitationSetup*`, new `lib/invitationSetup*`, one mount point in the feed |
| C. RSVP form on the invitation | `components/feed/RsvpPrompt.tsx`, `components/feed/layout/FeedRsvpBlock.tsx`, `components/publicFeed/PublicFeedRsvpBlock.tsx`, `hooks/{useInvitationRsvp,usePublicFeedRsvp,useRsvpPromptVisible}.ts`, `components/saveMyDate/invitation/sections/info/RsvpForm.tsx` |
| D. One admin theme editor | `components/admin/saveMyDate/themes/`, `hooks/{useThemeEditor,useThemeFeedEditSource,useBackgroundSettings}.ts`, `lib/adminInvitationThemes.ts` |
| E. Theme step (KAN-345), default look (KAN-346) | branch `claude/kan-345-wizard-theme-step`: `components/event/create/wizard/`, `lib/createEvent*`, `lib/themeFeed.ts`, `hooks/useFeedThemeSwitch.ts` |
| F. Wizard for other event types | design first; code only after B is on `staging` |

Need a change in another piece's file? Message that session instead of editing it. In `messages/*.json` add keys only in your own namespace.

Merge order: E's KAN-345, then A, then B, C and D in any order, then F. Everyone can start now; bring your branch up to date with `staging` before asking to merge.

## A. Finished look

- Each section gets the light or dark background its theme gives it, alternating as in the original ("they're part of the themes themselves really"). This reverses the 2026-11-23 one-background decision.
- Text is always readable on its background.
- The couple's names sit under the main photo.
- Sections follow the original project's order. No duplicate gallery or contact.
- Bride's and groom's photos sit in the theme's frames.
- Wishbook, music and gift are drawn on the theme.
- Hosts see sample content where they filled in nothing. Guests see only real details, plus a general invitation text.
- **New events only.** Use the existing `EVERY_SECTION_SINCE` cut-off (it moves to the release day). Older events don't change.
- The gift section gets an account holder field, `accountHolder`, beside `bank` and `iban`. The section schemas are strict on both sides, so the backend schema goes first. B depends on this name.

## B. Setup wizard

Opens by itself on the host's first visit to their new invitation, and can be opened again later. Closing it is remembered. The editor doesn't change.

### Steps

1. **Names.** Two names.
2. **When and where.** Date, time, ceremony name and address. A checkbox adds a reception: name, time, address.
3. **Photo.** Goes at the top of the invitation.
4. **Invitation text.** Ready-made texts from the admin library (`useFeedReadyTexts`), or "write your own", which scrolls to the box and focuses it.
5. **Extras.** Then a finish screen that opens the invitation.

Above the form, the screen shows the section being filled in, drawn in the event's theme and updating as the host types. Faded text is an example only the host sees.

### Rules

- Everything is optional.
- **The places are the event's schedule sessions, never a second copy.** The ceremony is the main session (`isMain`), the reception the secondary one (`isSecondary`): `locationName`, `locationAddress`, `startAt`. An existing reception starts ticked and filled in. Unticking it deletes the session, so confirm first. The map link comes from name and address (`mapsUrl`).
- Extras left out in step 5 are hidden and can be added again from the edit bar's +. If the host closes the wizard before step 5, every section stays visible to them.
- The reply-by date is the event's own `rsvpDeadline`.
- Events with the `wishlist` module already have a gift account (`EventGiftAccount`, encrypted, primary host only). There the wizard fills that one in, not the gift section.
- Not in the wizard, only in the editor: Facebook, TikTok and SMS contacts, photos of parents and wedding sponsors, further stops in the schedule.

### Bottom bar

The edit bar's look exactly (`components/feed/phase/barStyles.ts`), the same on phone and desktop. Icons only; the name is the `aria-label` and `title`.

| Place | Button | What it does |
|---|---|---|
| 1 | Back (left arrow) | Previous step. Greyed out on step 1. In an extra's form: back to the list, keeping what was typed. |
| 2 | Preview (eye) | Shows the whole invitation as it is now. Stays lit. Eye or Back returns to the same place. |
| 3 | Main, round, logo gradient (right arrow) | Saves the step and moves on. A check mark on step 5 and in an extra's form. |
| 4 | Skip | Moves on and leaves this step as it was before the host opened it. Greyed out in an extra's form. |
| 5 | Close (×) | Closes the wizard and shows the invitation. |

Only the progress line is at the top. When there is more below, the last row fades and a small white round arrow shows above the bar; tapping it scrolls, and it goes away at the end.

### Extras, in this order

RSVP (ticked from the start; reply-by date), Schedule (no form, uses the sessions), Contact (phone, Instagram, email for each partner), The couple (a photo each, `coupleProfiles`), Parents (each side's names, `parentsPhoto`), Wedding sponsors (a name each), Accommodation (several), Gift (account holder, bank, IBAN), Dress code (tap colours, none at first), Our story, Gallery, FAQ (several).

Tapping an extra adds it and opens its small form. "Remove" sits beside the form's title.

FAQ and accommodation: one item open at a time, in a soft grey box with two separately outlined white fields, each with a visible label. The others are a compact row with a pencil. A bin beside the box, in its own space, only when there is more than one. Empty ones are dropped.

### Wording to approve

| EL | EN |
|---|---|
| Τα ονόματά σας | Your names |
| Πότε και πού | When and where |
| Η φωτογραφία σας | Your photo |
| Μπαίνει στην κορυφή της πρόσκλησης. | It goes at the top of the invitation. |
| Το κείμενο της πρόσκλησης | Your invitation text |
| Τι άλλο θέλετε να δείξετε; | What else would you like to show? |
| Μπορείτε να το αλλάξετε αργότερα. (existing) | You can change it later. (existing) |
| Όνομα, Ημερομηνία, Ώρα, Τελετή, Δεξίωση, Όνομα χώρου, Διεύθυνση | Name, Date, Time, Ceremony, Reception, Venue name, Address |
| Θα ακολουθήσει δεξίωση | There is a reception afterwards |
| Επιλογή φωτογραφίας / φωτογραφιών, Αλλαγή φωτογραφίας | Choose photo / photos, Change photo |
| Γράψτε το δικό σας | Write your own |
| Πίσω, Προεπισκόπηση, Συνέχεια, Παράλειψη, Κλείσιμο, Έτοιμο, Αφαίρεση | Back, Preview, Continue, Skip, Close, Done, Remove |
| Βήμα {n} από 5 | Step {n} of 5 |
| Η πρόσκλησή σας είναι έτοιμη | Your invitation is ready |
| Δείτε την πρόσκληση | See the invitation |
| Απάντηση έως | Reply by |
| Γονείς: {name} | Parents: {name} |
| Τηλέφωνο, Email, Instagram | Phone, Email, Instagram |
| Κουμπάροι, Ονοματεπώνυμο, Προσθήκη κουμπάρου/κουμπάρας | Best man & maid of honour, Full name, Add person |
| Δικαιούχος λογαριασμού (existing), Τράπεζα, IBAN | Account holder (existing), Bank, IBAN |
| Όνομα καταλύματος, Ερώτηση, Απάντηση, Η ιστορία σας | Hotel name, Question, Answer, Your story |
| Προσθήκη ερώτησης, Προσθήκη καταλύματος (existing) | Add question, Add place to stay (existing) |

Use the app's existing label wherever it already has one, extras' names included, and list only what is new.

## C. RSVP form on the invitation

Today guests see only a strip, "Θα παραστείτε; Ναι / Όχι", hosts see nothing, and edit mode shows a placeholder.

- The invitation carries the full form in the theme's colours, like the original project, with the app's existing wording. Reuse `RsvpForm`.
- Hosts see it but can't send it.
- Signed-in guests don't retype what is known.
- After replying, guests see their answer.
- Replies go to the same guest list, with the same reply-by date rules.

## D. One admin editor

Admins create, design, save and publish a theme on the real feed, and hosts get exactly what was saved. Graduation joins the event types a theme can be made for.

## F. Other event types

- Baptism: the baby's name in step 1, the baby's photo in step 3, parents and godparents in step 5. No couple and no wedding sponsors.
- Birthdays, parties, graduations: one name or title, one place. Graduates for graduations.

The owner sees the baptism version before anything is built.

## Later

- Move `EVERY_SECTION_SINCE` to the release day.
- Check on a real iPhone and Android phone.
