# Graduates as the event's top (KAN-306)

Epic KAN-300 (Graduation event type). Follows KAN-302 (the Graduates block and its five styles), which is on staging.

## Why

The staging check of KAN-302 (2026-11-28) showed the Graduates block as a section of its own, under a banner photo. The owner found it looked off: on a Graduation event the graduates *are* the event, so they should take the banner's place. A photo with a big cap sticker on it also looked cheap at banner size.

## What the owner chose (2026-11-29, from mockups)

1. On a Graduation event the graduates replace the banner at the top, in **both** the Invitation and the Social Feed.
2. Layout "A · side by side": the graduates' photos fill the top, each with the name and degree on it.
   - 1 graduate: one photo fills the top.
   - 2–3: side by side in one row.
   - 4 or more: the top grows into rows of two and three: 4 = 2+2, 5 = 2+3, 6 = 3+3, 7 = 2+3+2, and so on (rows of 3, with rows of 2 at the edges to even out the count).
3. Graduation touch: two small white caps tossed in the top corners, never a cap placed on a person.
4. A graduate without a photo: a tile in the theme colour with the graduate's initials, plus the name and degree.
5. No graduates yet: the host sees a tile in the top's place that adds the first graduate. Guests see the normal banner (the cover photo or the theme art) until there is a graduate.
6. One list of graduates, edited once: name, degree, university, photo, and up to three free-text fun facts.
7. The Graduates section stays, optional, from the Add list. It becomes a swipe-through of one card per graduate: photo, name, degree (and university), and the numbered fun facts. It reads the same list as the top.
8. The five styles (Plain, Cap, Stickers, Polaroids, Cover) stay on that section and restyle its cards.
9. The event title goes under the photos, in the page's ink, as it does under a theme illustration today. The Invitation | Social Feed pill stays on the top's bottom edge.

## Design

### Where the list lives

The feed layout's cover block (`feedCover`) holds the list: `feedCover.data.graduates`, the same graduate shape as today plus `facts`. The cover block is always on the page and can't be removed, so the top never loses its graduates when the host removes the cards section.

- `graduateSchema` gains `facts: text[]`, max 3, each a short line. The text type and length follow the other short text fields.
- `feedCover` data: `{ graduates?: Graduate[] }`, max 10 graduates (today's limit). Other event types never set it.
- The `graduates` section keeps `title` and `style`. Its `graduates` list stays in the schema as optional, read only by the upgrade below, and is no longer written.
- **Upgrade:** a feed layout read with a `graduates` section that still has its own list, while the cover has none, moves the list to the cover. Only staging has such layouts, since KAN-302 isn't released.
- **guestwall-be:** regenerate `invitation-document.schema.json` and the samples (`scripts/save-my-date/export-json-schema.ts`). Keep `FeedLayoutRules` as it is (the cover's data is free on every plan, since the top is the event's own banner). Backend PR first, then the frontend.

### The top

`FeedCoverBlock` draws a new `GraduatesTop` in place of the `Banner` when the event is a Graduation event and the cover's list has at least one graduate with a name or a photo.

- It reads the list from the feed layout's cover block, which `FeedTop` already has (`view.frame.cover`). Both modes draw `FeedCoverBlock`, so both get it.
- A grid of rows: each row's tiles share the width; one row is about 300px tall at phone width, rows of three about 175px, and rows of two about 200px. Photos cover their tile with `object-position` near the top, so faces stay in.
- Each tile has a dark gradient at the bottom with the name (title font) and the degree (small caps).
- Tiles without a photo show the theme colour with the initials.
- The caps are an inline SVG layer over the top corners, decorative, with `aria-hidden`.
- The session and gift buttons stay where the banner has them.
- The event title goes under the grid with `BannerTitle`.
- Alt text: each photo's alt is the graduate's name.

**Host, no graduates yet:** the top shows an empty tile, the same size as the banner, with the existing "Προσθήκη αποφοίτου" action. In edit mode it adds a graduate and opens the cover's settings. Outside edit mode it starts edit mode on the cover's settings. Any wording beyond the existing label is asked for first.

**Edit mode:** each tile gets the person photo tools already used in the Graduates block (`FeedPersonPhotoTools`: add, change, delete), stacked in the tile's top-right corner like the Cover style's. Tapping the cover's settings opens the sheet below.

### Editing the list

On a Graduation event, the cover block's settings sheet gains a Graduates group above its event parts (cover photo and title). It reuses today's `GraduatesSettings` list: rows by name, add, reorder, delete, and the open graduate's fields. The open graduate also gets fun facts: up to three single-line fields, with an add button for the next one. The style picker moves to the cards section's own settings.

### The cards section

`GraduatesSection` reads the graduates from the render context on the feed: `ctx.graduates`, set from the cover block, following how `ctx.eventDetails` gives Date and Places the event's own values. The section's settings keep the title and style; its list rows are gone, since the top's settings edit the list.

- The track scrolls sideways with scroll snap. Each card is about 290px wide at phone width, so the next card peeks in. Dots under it show which card is in view; a desktop width shows two cards if the column allows.
- Card content: photo, name, degree and university, then the fun facts as a numbered list (only when there are any).
- **Styles on the cards:**
  - Plain: a white card with a rounded photo.
  - Cap: the cap sits on the card's photo corner, at card size, not banner size.
  - Stickers: the stickers go around the card's photo.
  - Polaroids: the card is a polaroid, with the name written under the photo.
  - Cover: the photo fills the card, with the texts over it.

  Each reuses the KAN-302 pieces at card size.
- With no graduates the section shows nothing to guests, and to the host only its title. The settings point to the top for the list. Any wording is asked for first.

### Copy (all to be approved by the owner before it goes in, old → new, both languages)

- The fun facts field label and its add button.
- Anything the empty top tile says beyond "Προσθήκη αποφοίτου" / "Add graduate".
- Anything the empty cards section says to the host.
- No change to the section's default title "Οι απόφοιτοί μας", or to the five style names.

### Not changing

- Other event types' banners.
- The event's cover photo (still used for the event card, sharing image and Overview). It just isn't drawn on a Graduation event's top once there's a graduate.
- The standalone Save my date editor (it never offered Graduates).

## Testing

- **Unit:**
  - the row split for 1–10 graduates;
  - the upgrade that moves a section's list to the cover;
  - schema limits (10 graduates, 3 facts);
  - `addableFeedSectionTypes` still offers Graduates on Graduation events.
- **Component:**
  - `GraduatesTop`: 1, 2, 3, 4, 5, 7 graduates; no photo; host empty tile; guest fallback to the banner;
  - the cards section in each style, with and without facts;
  - the settings group with fun facts (add, edit, the limit of three).
- **Stories** (visual check):
  - `Feed/Layout/FeedCoverBlock` graduates top at 1, 2, 3, 5, 7, no photos, host empty;
  - `Feed/Edit/FeedSectionPhotos` cards in each style;
  - the existing graduates feed stories updated to the cards.
- **Staging:** the test event "Δοκιμή αποφοίτησης KAN-302", at phone and desktop width, in both modes:
  - as host and as guest;
  - with 1, 2, 3 and 5 graduates;
  - with the cards section in each style.
