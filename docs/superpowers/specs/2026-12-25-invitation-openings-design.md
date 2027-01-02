# Invitation openings: envelope, doors, bow, glass

Date: 2026-12-25. Approved by the owner the same day: looks, names, wording and pace in pop-ups, then this spec. Epic KAN-347 (KAN-348 to KAN-351). Plans: [backend](../plans/2026-12-25-kan-348-opening-field-backend.md), [app](../plans/2026-12-25-kan-347-invitation-openings.md).

The first time a guest opens an invitation, it arrives closed. A tap opens it onto the invitation. The first version has four openings, drawn in code in the event's own theme colours. New ones are added in code, from the designer's pictures or later a short clip.

Sample the looks were approved on: https://claude.ai/artifact/W7GJDRmW887RFXhgUrAAK5 (private to the owner).

## The four openings

| Id | What happens on tap | Length |
|---|---|---|
| `envelope` | The seal is pressed and the flap opens. A card slides out, grows to fill the screen and becomes the invitation. | about 3 s |
| `doors` | Two panelled doors with the seal between them swing open onto the invitation. | about 2 s |
| `bow` | The bow unties, the ribbon slides off and the cover lifts away. | about 2.5 s |
| `glass` | The invitation shows blurred, then clears from the spot the guest tapped. | under 2 s |

- **Phones:** the opening fills the screen.
- **Computers:** the envelope is upright, on the theme's background. The other three fill the window.
- **Text:** the envelope and bow show the event's title. The envelope and doors have the couple's initials on the seal, and the glass shows them in the middle.
- **Initials:** a title of exactly two names joined by `&`, `+`, `και` or `and` gives two initials without accents (Μ&Γ). Any other title gives a heart for a wedding, baptism, baby shower or gender reveal, and a star for every other type.
- **Colours:** from the theme the invitation draws with, the default look included (KAN-346). Paper is white with 27% of `primary`, the seal is `buttonBg` slightly darker, and the ink is `text` 22% darker. Text that is hard to read on its paper is darkened until it reaches 4.5:1.

## When it shows

It plays when all of these are true:

1. The page is in Invitation mode and nobody is editing it.
2. The viewer is not a host or co-host.
3. The event has an opening (next section).
4. This device hasn't opened or skipped it for this event.
5. The event day hasn't passed, in the event's time zone. An event with no date counts as not passed.
6. The link doesn't lead to one thing: a section (`?section=`) or a post (`?post=`, as notifications do). It then plays on the next plain visit.

- **Same for everyone:** signed-in guests on `/events/{id}/feed` and signed-out guests on `/q/{token}/feed` get the same opening. Joining afterwards doesn't show it again: both pages remember it under the real event id, which the join link's lookup already returns.
- **Seen** is stored when the guest taps or skips, not when it appears, so a reload before the tap shows it again. A different opening picked later isn't shown to someone who has already seen one.
- **Storage** is `localStorage`, kept in memory when the browser blocks it (as `lib/feedModeStore.ts`).
- **Again:** a small button at the end of the invitation plays it again, for everyone, hosts included. It stays after the event day.
- **Other first-visit things wait:** the Invitation | Feed tip, the vendor profile prompt, the role question and the announcement composer of a planner’s link come after the opening. The install banner is part of the page, so it is there when the opening ends.

## Which opening an event has

| Event | Opening |
|---|---|
| Host saved a choice | That one, or none |
| No choice saved, created from `OPENING_SINCE` | `envelope` |
| No choice saved, older | None, until the host picks one |
| Saved id this version doesn't know | `envelope` |

`OPENING_SINCE` must be moved to the release day in the release, as `EVERY_SECTION_SINCE`. It is never earlier than that date; a test checks this, because the signed-out page only gets `createdAt` for events newer than it.

## Host

- **Where:** a new section in edit mode's Theme sheet, after Design. Five choices, each with a small still picture in the event's colours: the four openings and none.
- **Saving:** the pick is held until Save and works with undo, as a theme pick.
- **Preview** plays the held pick over the page as guests see it, then returns to the sheet. It doesn't mark anything as seen.
- **Changing theme** keeps the opening. Both theme switches rebuild `overrides` today, so they must carry it over.
- The admin's theme editor, which shares this sheet, doesn't show the section.

## How it is built

**One small piece per opening.** `lib/openings/openings.ts` lists the ids and `lib/openings/registry.ts` each one's component, loaded only when needed. Adding one means its id, an approved name in both languages (`InvitationOpening.names`), a component and its registry entry. An opening with pictures of its own loads them in that entry, with `loadPicture`, so it never appears half drawn. The backend, the picker and the pages don't change.

Each component gets the look (colours, fonts, theme pictures), the title, the seal's mark, the date, whether it is closed or opening, and where the tap was. It says when it has finished. It knows nothing about guests, storage or the page.

| Part | Job |
|---|---|
| `lib/openings/` | Registry, which opening an event has, when it shows, colours, initials |
| `lib/openings/seenStore.ts` | Seen on this device |
| `hooks/useInvitationOpening.ts` | Decides, holds the page, plays, ends |
| `components/openings/OpeningOverlay.tsx` | Full-screen layer: tap area, hint, Skip, focus |
| `components/openings/{Envelope,Doors,Bow,Glass}Opening.tsx` | The four openings |
| `components/feed/edit/FeedOpeningPicker.tsx` | The host's choices |

**The invitation is already there.** The page is drawn underneath before the opening moves, so there is no blank moment.

- Doors and bow uncover the real page. Glass is a blurred layer over it, with a clear circle that grows.
- The envelope's card is a light copy: the theme's page background, title and date. It grows to fill the screen, then fades into the real page over 260 ms. On an invitation with a cover photo the photo appears in that fade. The sample had no cover photos, so this needs its own look on staging.

**No flash.** Whether the guest has seen it is only known in the browser. Until then the page keeps its loading state, as it does today for the Invitation | Feed pick. This applies only to events with an opening.

**It never stands in the way.** If its code or pictures aren't ready within 2 seconds, or it fails, the guest goes straight to the invitation and, unless they had already tapped, it isn't marked as seen.

**Movement** uses the browser's own animations, on `transform`, `opacity` and `clip-path` only.

- Flap and doors: `perspective` goes on the parent, not inside the moving part's `transform`.
- The flap is two parts, front and back, one after the other, so nothing relies on hidden back faces.
- Glass: the clear circle is a polygon of a fixed number of points, which every browser we support can animate.
- Nothing is added to `landing.css`.

**Accessibility**

- The tap area is a real button with a name. Enter and Space open, Escape skips.
- The page behind is inert and doesn't scroll until the end, then focus moves to the invitation.
- With reduced motion on, a tap fades to the invitation in 400 ms.
- Pictures from the designer use the opening's name as alt text.

## Backend (first)

- `invitation-document.schema.json`: `overrides` gains `opening`, optional, `^[a-zA-Z0-9_-]{1,80}$`. The value is an opening's id or `none`.
- `FeedLayoutRules.picksOpening`: picking an `opening`, `none` included, needs `save_my_date`. One that is already saved doesn’t, so an event that loses the module can still save its feed.
- No migration. The public read already returns `overrides`. Later openings need no backend change.

`lib/invitation/document.ts` gains the same field. Both sides refuse unknown fields, so the backend goes out first. Once hosts have saved a choice, a frontend from before this change can't read those layouts, so a rollback must keep that one line.

## For the designer

Each envelope design is a set of separate transparent pictures. The app moves them and writes the names.

| Picture | Phone | Computer |
|---|---|---|
| Inside: back and lining | 1290 × 2796 | 1200 × 1632 |
| Front: the pocket, with the open V at the top transparent | 1290 × 2796 | 1200 × 1632 |
| Flap, closed, pointing down | on the same canvas | on the same canvas |
| Flap, open, pointing up, lining showing | 1290 × 1398, folding line on the bottom edge | 1200 × 816, the same |
| Seal, blank | 400 × 400 | same file |

- Draw the inside, the front and the closed flap on one canvas, so they line up, and export each piece separately. The open flap stands above the envelope, so it has its own.
- WebP or PNG with transparency, no names or initials on them, and no shadow from one piece onto another.
- On shorter phones about 250 px is cut from the top and from the bottom. Keep the seal and the names' space away from those edges.
- Mark the box where the names go, the centre of the seal and the line where the flap folds.
- All pictures of one design together: up to 400 KB per size after we compress them.
- Doors, a ribbon or something new: same idea, one picture per part that moves. Agree the parts first.

**Clips:** not in this version. The structure allows one later: an opening's component would play a silent 2 to 4 second clip with a still first frame.

## Copy (approved)

| Where | Greek | English |
|---|---|---|
| Hint | Πατήστε για να ανοίξετε | Tap to open |
| Corner button | Παράλειψη | Skip |
| End of the invitation | Ξανά το άνοιγμα | Watch the opening again |
| Screen reader, tap area | Άνοιγμα πρόσκλησης | Open invitation |
| Theme sheet heading | Άνοιγμα | Opening |
| Choices | Φάκελος · Πόρτες · Φιόγκος · Τζάμι | Envelope · Doors · Bow · Glass |
| Off | Χωρίς άνοιγμα | No opening |
| Play button | Προεπισκόπηση | Preview |

## Tests and checks

- **Unit:** which opening an event has, every "when it shows" rule, initials (accents, `και`, one name, three names), colours and contrast, theme switches keeping the choice, `OPENING_SINCE` not before `EVERY_SECTION_SINCE`.
- **Component:** tap, Skip, Escape, reduced motion, slow pictures, failed load, blocked storage, joining after a signed-out visit, pick and undo, preview marking nothing.
- **Backend:** valid and invalid `opening`, and the `save_my_date` gate.
- **Stories, with visual checks:** each opening closed, at one fixed moment midway, and finished, on phone and computer, on a light painted theme; closed also on a dark one and on the default look. The movement is the same on every theme. Also the picker.
- **Real phones before release:** an iPhone and an Android phone. The Safari engine we test with on Windows draws no perspective and no blur, so it can't show the flap, the doors or the glass properly. Check that the glass is blurred, that its initials stand clear of the title under them, and that it is smooth on both phones.

## Order

1. Backend field.
2. The layer, the rules and the envelope, on both guest pages.
3. Doors, bow and glass.
4. The host's choices and Preview.

Each is its own PR into `staging`. They are released together, so no host gets an opening they can't turn off.

## Not in this version

- Video clips, sound, and scratch, slide or passport openings.
- Hosts uploading their own envelope, or a designer upload in admin.
- An opening chosen by a theme.
- Openings on Social Feed, on the join page, or on by default in the demo.
