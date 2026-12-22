# Finished look (piece A of the ready invitation)

Part of [the shared design](2026-12-22-ready-invitation-design.md), section A. This file only adds how it works.

## Owner's answers (2026-12-22)

- **Guests** see the existing general invitation text while the host hasn't written one (wedding, baptism, other; Greek and English as in `SectionStart.hints`).
- **Gift:** the empty account holder field shows the host «Δικαιούχος λογαριασμού» / "Account holder" in grey.
- **Photos:** where the host has no photo yet, the theme's frame shows empty to the host. No gallery until there are photos. No sample photos.
- **Order** of a new wedding: main photo and names, invitation text, date, countdown, places, bride and groom, parents, gallery, wedding sponsors, our story, dress code, schedule, RSVP, accommodation, FAQ, gift, wishbook, music, vendors, contact the couple. The second gallery, the second contact and the separate names section are left out; + still adds them.

## Which events

A **new event** was created at or after `EVERY_SECTION_SINCE` and has Save my date. Every rule below asks that one question (`isReadyInvitation`), so moving the date moves all of it.

The **theme look** also needs a Save my date theme on the page and no background colour picked by the host. Without them a new event keeps today's page, with the new order, hints and guest text.

An older event draws exactly as today, in edit mode too. A theme switch may store new values in its layout, but nothing draws them.

## Backgrounds

- The feed draws a new event with the renderer the original invitation uses, instead of the feed's one-background rule.
- A theme switch stores the background the designer gave each section. "Auto" is stored as the slot it stood for in the theme (the first section and even places: top; odd places: content).
- A section the theme has no kind for takes a kin's background: bride and groom from the theme's custom section with two framed photos, sponsors from the other sponsors section, one contact from the other, the schedule block from the schedule with icons, the gift account block from gift, the gallery block from gallery.
- What is still "auto" is resolved when the page is drawn, to a slot neither neighbour uses.
- Social Feed keeps today's cover. The theme look is only on the Invitation.

## Readable text

Every text on a section reads at 4.5 to 1 or better against the background behind it. The browser measures the theme's three pictures once; each text colour, the designer's own included, is then drawn in the closest darker or lighter shade that reads there (`sectionTextCtx` in `lib/invitation/render.ts`, `readableShade` in `lib/pageTone.ts`). A colour under 2 to 1 (001's pale yellow names) takes the theme's main colour on that background instead. The hue and the pictures stay as the theme designed them, with no tint. On a picture too varied for any shade (theme 003's brown watercolour) the text is white on the app's soft dark tint. Most original themes write at 2.5 to 4 to 1, so their golds and browns come out a little darker on light bands and lighter on dark ones. A text with no colour of its own starts from the colour the theme uses most on that background.

Buttons keep the theme's text colour and take the closest shade of the button's colour it reads on. Text the original fades (labels, addresses, answers) is at full strength. A host's grey hints are faded to 80%, so they read at about 3 to 1 or better and still look like hints.

The host's own page text colour stays as picked, with the existing tint behind it. The same tint goes behind text on a photo the host chose.

Cards (FAQ, accommodation) take the theme's fill, and their texts a shade that reads on it. With no fill of their own they go dark under light text, so white never sits on half-transparent white.

Space a theme pulls in with a negative margin is left out: the feed's blocks are sized differently, and the pull made texts overlap.

## Cover

The theme's title style and the pictures around its frame (the floral divider) come with the theme switch: `feedCover.data.titleStyle` (new, optional) and theme pictures in the cover's elements. The event's title is drawn in that style under the frame. A title with one " & " takes three lines, as in the original. The words don't change.

The cover sits on the slot of the theme's first section. The feed's frame gets it as a part (`FeedTopParts.cover`), so a plain feed doesn't load the invitation's drawing code.

## Bride and groom

Each partner can hold the theme's frame: `coupleProfiles.data.partnerA.frame` and `partnerB.frame` (new, optional: frame id, scale, animation), set by the theme switch. The photo is drawn in it, centred. Guests see a frame only with a photo. One partner per row on phones.

## Wishbook, music and the other tool blocks

No white card: a full-width band on the theme's background with the theme's font and button. Wishes keep their own small cards.

## Hosts and guests

- The host sees the existing grey hints in empty fields on the page too, not only in edit mode. Guests, and the host previewing as a guest, don't.
- A new event's dress code starts with no colours, so guests see none until the host picks some.

## Backend

`accountHolder`, `titleStyle` and `frame` are optional fields in `invitation-document.schema.json`. The signed-out feed (`PublicFeedDto`) also sends the event's `createdAt`, so a signed-out guest gets the same look as a member; without it the page is drawn as an older event. No migration. The backend goes first: it refuses unknown fields.

## Not here

- The admin's theme screens (piece D) still show a theme's feed the old way: their sample event is dated July 2026.
- Moving or zooming a partner's photo inside its frame.
