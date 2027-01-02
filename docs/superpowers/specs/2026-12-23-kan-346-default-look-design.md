# KAN-346: a finished look for invitations without a theme

Piece E, second half, of [the shared design](2026-12-22-ready-invitation-design.md). Builds on piece A, [the finished look](2026-12-22-finished-look-design.md) (branch `claude/ready-invitation-look-015064`), so it goes into `staging` after it.

## Why

A new invitation without a Save my date theme is plain: an empty grey banner, black text on white, no pictures of the places. Birthday, baby shower, gender reveal, graduation, private party, social event and reunion have no theme on staging, so that is all their hosts can get.

## Owner's decisions (2026-12-22 and 2026-12-23)

- **Look C, "Island arch":** a painted view in an arch, the names under it, the event's own colours, a painted picture for each place.
- **Style:** detailed watercolour, realistic.
- **Only the Invitation.** The Social Feed doesn't change at all, and neither does the single page of an event without Save my date.
- **Seven looks:** wedding, baptism, birthday, graduation, baby shower, gender reveal, and one evening look for private party, social event and reunion.
- **New events only.** (Production has no invitations yet.)
- **Baptism** shows the font, the candle and the christening gown.

The approved pictures: https://claude.ai/artifact/MRay7C9SNPZpemVASYg2su

## When it shows

All of these:

1. The event is a new one with Save my date (`isReadyInvitation`, piece A's one question; same cut-off, `EVERY_SECTION_SINCE`).
2. The page has no Save my date theme (`themeId` is the wall theme).
3. The host has picked none of the app's other themes (`event.theme` is empty) and no page background colour. Either of those is the host's own choice and wins.
4. The Invitation is on screen, for the host, members and signed-out guests, and in edit mode.

Otherwise the page draws as it does without this change. Picking a theme replaces the look; going back to no theme brings it back. Nothing about it is stored in the invitation, so a later change of the pictures reaches every such event.

Weddings and baptisms made in the wizard start on a theme (KAN-345). They show this look when the host takes the theme off, or when the theme couldn't be saved.

## What it draws

### Top

- The arch, with a thin line around it. Phone: 80% of the width. Wider: 400 px at most.
- In the arch: the event's cover photo, filling it and centred; without one, the painted view.
- Host without a photo: the existing "add cover photo" button at the bottom of the arch, with its existing wording and link. Guests see the view alone.
- Under it the title, as piece A writes titles.
- Behind the top, the event's light colour fading to white.
- The gift button stays where it is. No round place buttons, as on every invitation.

**Graduation.** With graduates, their photos stay at the top as today, in this look's colours. Without any, the arch shows the painted view, and the host's button is the existing "add graduate" one in place of "add cover photo".

### Sections

White and the event's light colour, alternating by piece A's rule. Titles, dates and the countdown in Alegreya, body text in Geist, both already loaded. Text and buttons in the event's dark colour.

The date starts in the existing "editorial" layout (weekday, large number, month, between thin lines). It is an ordinary starting value the host can change.

### Places

| Event | Main place | Second place | Third place |
|---|---|---|---|
| Wedding | Church | Champagne | Drinks |
| Baptism | Font | Table | Drinks |
| Birthday | Cake | Drinks | Table |
| Graduation | University | Champagne | Table |
| Baby shower | Pram | Table | Drinks |
| Gender reveal | Gift box | Drinks | Table |
| Party, social event, reunion | Villa | Drinks | Table |

Drawn about 200 px wide. The third place appears only where the section has one. A place's picture shows only with the place, as a theme's does. Alt text is the place's name, as today.

Weddings and baptisms follow the finished look: no line with the sessions' names, and the existing sentence when the reception is at the same place. On other events the picture doesn't say what is held there, so the sessions stay named.

### Colours

Text on the light colour reads at 6.5 to 1 or better; the usual minimum is 4.5.

| Look | Text and buttons | Lines | Light band |
|---|---|---|---|
| Wedding | `#6b3f24` | `#c08a55` | `#fce9d8` |
| Baptism | `#27516c` | `#6d9fc2` | `#e2f0f8` |
| Birthday | `#7a2f52` | `#c9708a` | `#fbe3e4` |
| Graduation | `#1f3f6b` | `#b5924c` | `#e6eff8` |
| Baby shower | `#4d5a3c` | `#a9a07a` | `#eef1e6` |
| Gender reveal | `#4a4a86` | `#c78fb0` | `#f3e8f4` |
| Evening | `#1f4a55` | `#b98645` | `#e7efec` |

## How it works

- `lib/defaultLook.ts`: event type to look. A look is an ordinary `ThemeDesign` (colours, fonts, `art.ceremonyIcon`, `receptionIcon`, `welcomeIcon`) plus its view and top colour. Its pictures have fixed ids that resolve to files in `public/default-look/`, so the existing sections draw them with no change of their own.
- `hooks/useFeedTop.ts`: when the look applies, the invitation's context (`ctx`) is built from it, with `themeLook` set, so piece A's backgrounds, readable text and tool blocks apply. `pageCtx`, which the Social Feed draws from, isn't touched. `backdrop` stays null. Behind the top of the Invitation the page has the look's own tint, fading to white; the Social Feed's page doesn't.
- `components/feed/layout/DefaultLookCover.tsx`: the arch. `FeedCoverBlock` draws it in the banner's place when the context carries a look.
- An unknown event type gets the evening look.

**Pictures:** 7 views (1024 px) and 10 place pictures (400 px, drawn at 200), WebP, white background cut away so they sit on either band. A visitor downloads one view and the places on their page. Target: at most 200 KB for the view and 60 KB for each place, places loaded when scrolled to. The view is loaded first, as the banner photo is today. The originals are in the Figma file "Invitation art samples".

### Changes needed in piece A's files

Asked of that session, not edited here:

- `isReadyInvitation` events on the wall theme start with `displayStyle: 'editorial'`.
- `ctx.themeLook` works with a design that has no background pictures: bands use the design's colours.

## New wording

Only the views' alt texts, read aloud by screen readers and not shown. Approved by the owner on 2026-12-23. Invitations are private pages that search engines don't index, so these say what the picture shows.

| Look | EL | EN |
|---|---|---|
| Wedding | Λευκό εκκλησάκι με γαλάζιο τρούλο πάνω από τη θάλασσα στο ηλιοβασίλεμα | White chapel with a blue dome above the sea at sunset |
| Baptism | Κολυμπήθρα, λαμπάδα και βαφτιστικό φόρεμα έξω από νησιώτικο εκκλησάκι | Baptismal font, candle and christening gown outside an island chapel |
| Birthday | Τούρτα γενεθλίων με κεράκια και μπαλόνια δίπλα στη θάλασσα | Birthday cake with candles and balloons by the sea |
| Graduation | Καπέλο αποφοίτησης, πτυχίο και στεφάνι ελιάς στα σκαλιά πανεπιστημίου | Graduation cap, diploma and olive wreath on university steps |
| Baby shower | Καρότσι μωρού, αρκουδάκι, δώρα και μπαλόνια σε ανθισμένο κήπο | Baby pram, teddy bear, gifts and balloons in a garden in bloom |
| Gender reveal | Ροζ και γαλάζια μπαλόνια βγαίνουν από ένα κουτί δίπλα στη θάλασσα | Pink and blue balloons rising from a box by the sea |
| Evening | Στρωμένο τραπέζι με κεριά και φωτάκια πάνω από τη θάλασσα το βράδυ | Candlelit table under string lights above the sea in the evening |

**On a public page the same picture gets a different alt text**, written for that page and the words people search for. The owner wants more keywords there than a first draft had (2026-12-23), so those texts need keyword research and their own approval when a picture is placed on such a page. Nothing here changes a landing page.

## Tests

- **Unit:** every event type has a look, every picture file exists, every text colour reads at 4.5 or better on white and on its band.
- **`useFeedTop`:** the look applies to a new event without a theme; not to an older event, one with a theme, one with another theme or a background colour, or one without Save my date. `pageCtx` is the same with and without the look.
- **Cover:** view without a photo, photo with one, the host's button, no button for guests, the graduation cases.
- **Stories:** the whole invitation for each of the seven looks (phone and desktop), one with a photo, one as a guest, one in edit mode, and a Social Feed story that must not change.
- **By hand:** a new event of each look on a local stack at 390 and 1280, signed in and signed out.

## Not here

- The Social Feed and the single page.
- Letting the host switch between looks, or move the photo in the arch.
- The setup wizard's previews and the demo.
- New Save my date themes.
