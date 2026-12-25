# Setup wizard for weddings

Piece B of [the shared design](2026-12-22-ready-invitation-design.md). That file has the steps, the bottom bar and the extras; this one has what was decided while planning the build. Wording and the choices marked "owner" were approved in popups on 2026-12-22.

## When it opens

- **By itself**, on the feed, for a host who can edit the invitation (`useFeedEditMode().canEdit`), when the event is a wedding, was created on or after `EVERY_SECTION_SINCE`, and has no setup marker.
- **Again**, from Event overview (owner): a second button "Οδηγός πρόσκλησης / Invitation guide" beside "Start editing". It links to the feed with `?setup=1`, read once and removed like `?edit=blocks`. Weddings only, any creation date. The editor doesn't change.
- Not while editing, and not until KAN-345's quiet theme retry is over (below).

**Remembered on the event**, so it holds on every device and for every host: `brandingSettings.invitationSetup`, `'closed'` or `'done'`. That map is the event's own free-form one, nothing else uses it, and it needs no backend change. PATCH replaces the whole map, so the wizard sends the current map plus its key. A failed PATCH is not shown to the host; the same mark is kept in `localStorage` so this device doesn't ask again. `'done'` never goes back to `'closed'`.

**With KAN-345.** On the first visit `usePendingFeedTheme` may still be saving the theme picked in the create wizard, which raises the layout's revision. The wizard waits while that retry runs and opens once it saved or failed, so it always reads the final theme and revision.

## What each step reads and saves

The main button saves. Skip puts the step back as it was when it opened. Close saves nothing more; with typed changes not saved yet it asks first, with edit mode's existing leave dialog.

| Step | Read from | Saved to |
|---|---|---|
| Names | event title "A & B"; a title that isn't a pair goes whole in the first field | PATCH event `title`: the filled names joined with " & "; both empty changes nothing |
| When and where | event start and place; the `isSecondary` session | PATCH event for the date and ceremony (the backend mirrors both to the main session); create, change or delete the secondary session |
| Photo | event cover | upload as `COVER` when picked; PATCH event `coverMediaId` |
| Text | the layout's `invitation` section | feed layout |
| Extras | the layout, `rsvpDeadline`, the gift account | each form's check saves that extra; the step's check hides the ones left out and marks `'done'` |

- A new reception is titled with the existing "Δεξίωση / Reception". A reception time earlier than the ceremony's is the next day.
- Moving the date moves the event's end by the same amount, so the end never lands before the start.
- The date or time of an event that started can't change, so those fields are off.
- `mapsUrl` is rewritten only when the name or address changed, so a link the host pasted stays until then.
- **Unticking an existing reception** asks (owner): "Να διαγραφεί η δεξίωση; / Delete the reception?", "Θα αφαιρεθεί και από το πρόγραμμα. / It will be removed from the schedule too.", Cancel / Delete. The session is deleted when the step is saved, so Skip and Close keep it.
- The API can't clear a date, a reply-by date or the cover. An emptied date field leaves the saved value.

**Saving the layout.** The wizard starts from the current revision. When someone else saved meanwhile, it reads the layout again, puts only the sections it changed on top, and saves once more. If that fails too it shows the existing "couldn't save" message and stays on the step with everything typed.

**The partners' names inside sections** come from step 1, in the order typed; the app doesn't guess who is the bride. `coupleContact` names and the parents' labels are filled when they are blank, still the starting "Νύφη / Γαμπρός", or equal to the previous name. `coupleProfiles` gets names only with a photo, because a name alone would show the section to guests. Its starting roles and "family" headings are emptied then.

## Extras

An extra stands for one place in the layout: a section type, or a module block. An event without the module has no tile for it.

| Extra | Place |
|---|---|
| RSVP | `feedRsvp` (module `rsvp`) |
| Schedule | module block `schedule`, or a saved `program` / `programIcons` |
| Contact | `coupleContact`; a saved `contact` counts when there is no other |
| The couple | `coupleProfiles` |
| Parents | `parentsPhoto` |
| Wedding sponsors | `weddingSponsors` |
| Accommodation | `accommodation` |
| Gift | `gift`, or with the `wishlist` module its block and the event's gift account |
| Dress code | `dressCode` |
| Our story | `ourStoryProposal` |
| Gallery | `gallery` |
| FAQ | `faq` |

- **Ticked when the step opens:** the section is shown and either it has something for guests, or the wizard was finished before. RSVP is ticked from the start.
- Finishing hides the unticked ones (`visible: false`); ticking shows it again, or adds it when it was deleted. Sections that are not extras (date, countdown, places, tools) are left alone.
- "Remove" unticks and keeps what was typed, in case the host taps it again.
- The gift account is the primary host's only. A co-host on an event with `wishlist` gets the Gift tile without a form.
- A place to stay has a name, an address, and an optional phone, email and website (since 2026-12-25). FAQ and accommodation keep the fields the wizard doesn't show. Empty rows are dropped.

## For other event types

`lib/invitationSetup/config.ts` holds one entry per event type: its steps in order, its extras in order. A step or extra names its fields and its form; the shell, bar, saving and opening rules know nothing about weddings. "Wizard for other events" adds an entry, any new forms, and opens it by adding the type. Without an entry the wizard never opens.

## Screen

Built as in the preview: a full-screen layer above the feed, picture and sheet stacked on a phone, side by side from `lg`. It is a dialog with a name, holds focus, and gives it back when it closes. Phone Back does what the bar's Back does, and closes the wizard on step 1. Loaded only when it opens.

The picture is the feed's own drawing (`useFeedTop` with a draft document and a draft event), inert, so it matches the feed in every theme. Examples use the existing `SectionStart.hints`. Preview draws the whole invitation as a guest would see it.

### Typing on a phone (owner, 2026-12-25)

- **The keyboard never opens by itself.** A step or an extra's form opens on its title. Only "Add" (a place, a person, a question) puts the cursor in the new empty field.
- **While the keyboard is open, only the field being typed in shows,** right above the keyboard, with a round button to the next field (a tick on the last one). The keyboard's own Next and Done do the same. The title and the bar are hidden.
- **The picture has the rest of the screen,** at its real size, at the part being filled in. Closing the keyboard brings the whole form back at that field.
- A problem with a field (a website that is not a link) is said when the host leaves it, not while they type.
- Side by side with the picture (`lg` and up) nothing changes.

## Wording

New, approved (EL / EN), in the `InvitationSetup` namespace:

Τα ονόματά σας / Your names · Πότε και πού / When and where · Η φωτογραφία σας / Your photo · Μπαίνει στην κορυφή της πρόσκλησης. / It goes at the top of the invitation. · Το κείμενο της πρόσκλησης / Your invitation text · Τι άλλο θέλετε να δείξετε; / What else would you like to show? · Θα ακολουθήσει δεξίωση / There is a reception afterwards · Γράψτε το δικό σας / Write your own · Η ιστορία μας / Our story · Γονείς: {name} / Parents: {name} · Η πρόσκλησή σας είναι έτοιμη / Your invitation is ready · Δείτε την πρόσκληση / See the invitation · Οδηγός πρόσκλησης / Invitation guide · the reception question above.

Everything else is an existing label. Four existing ones replace the preview's: Προθεσμία RSVP, Όνομα καταλύματος, Όνομα τράπεζας, Επιλέξτε φωτογραφία.

## Not included

Everything the shared design leaves to the editor; clearing a date or cover; baptisms and other events; a backend change (only A's `accountHolder` is needed, already built).
