# Finished look (piece A of the ready invitation)

Part of [the shared design](2026-12-22-ready-invitation-design.md), section A. This file only adds how it works.

## Owner's answers (2026-12-22)

- **Guests** see the existing general invitation text while the host hasn't written one (wedding, baptism, other; Greek and English as in `SectionStart.hints`).
- **Gift:** the empty account holder field shows the host «Δικαιούχος λογαριασμού» / "Account holder" in grey.
- **Photos:** where the host has no photo yet, the theme's frame shows empty to the host. No gallery until there are photos. No sample photos.
- **Order** of a new wedding: main photo and names, invitation text, date, countdown, places, bride and groom, parents, gallery, wedding sponsors, our story, dress code, schedule, RSVP, accommodation, FAQ, gift, wishbook, music, vendors, contact the couple. The second gallery, the second contact and the separate names section are left out; + still adds them.


### 2026-12-23

The page must look like the original's ready designs. Still as decided on 2026-12-22: the order, the empty frames and no sample photos.

- **Places:** no line with the sessions' names over a place. With one venue for both: «Θα ακολουθήσει δεξίωση στον ίδιο χώρο» / "Reception follows at the same venue." (existing text).
- **Schedule:** a line under the heading. Weddings: «Η ροή της ημέρας μας» / "Our day at a glance". Baptisms: «Η ροή της ημέρας της βάπτισης» / "The baptism day at a glance" (existing texts).
- **Dress code:** a new section's heading starts as "Dress Code" in both languages, not "DRESS CODE". Saved headings stay.

## Which events

A **new event** was created at or after `EVERY_SECTION_SINCE` and has Save my date. Every rule below asks that one question (`isReadyInvitation`), so moving the date moves all of it.

The **theme look** also needs a Save my date theme on the page and no background colour picked by the host. Without them a new event keeps today's page, with the new order, hints and guest text.

An older event draws as before until its host picks a Save my date theme. From that pick on, its invitation gets the theme's design like a new event: the section backgrounds, frames, readable text, icons, schedule and width (owner, 2026-12-23: every event on production counts as older on release day). The host's texts, photos, order and hidden sections stay, and no section is added. The general guest text, the grey examples and the starting sections stay for new events only.

The pick is known by the layout itself, with no new field: the switch always stores `titleStyle` on the cover, an empty one when the theme has none (`hasThemeDesign`, `lib/feedThemeLook.ts`). No layout saved before the finished look has it, so such a page stays as it was. Everyone reads the same layout, so guests, signed-out visitors and the host see the same page. Undo and Cancel bring back the layout from before; "No theme" and a page colour take the design off.

A theme saved before the finished look can be picked again: tapping its card, already ticked, puts its design on.

## Backgrounds

- The feed draws a new event with the renderer the original invitation uses, instead of the feed's one-background rule.
- A theme switch stores the background the designer gave each section. "Auto" is stored as the slot it stood for in the theme (the first section and even places: top; odd places: content).
- A section the theme has no kind for takes a kin's background: bride and groom from the theme's custom section with two framed photos, sponsors from the other sponsors section, one contact from the other, the schedule block from the schedule with icons, the gift account block from gift, the gallery block from gallery.
- What is still "auto" is resolved when the page is drawn, to a slot neither neighbour uses.
- Social Feed keeps today's cover. The theme look is only on the Invitation.

## Width

On a wide screen each section's background reaches both edges of the window (`lib/feedColumn.ts`). The contents keep the original's widths: 760px, 980px for the couple, the parents and other columns, 920px for accommodation. The rest of the page (top row, prompts, posts) stays in its column. Social Feed keeps the one column, and so does an older event until its host picks a theme.

The heights the theme's designer worked with are left out of a new event: the original never shows them to guests. A feed version's own heights are kept.

## Readable text

Every text on a section reads at 4.5 to 1 or better against the background behind it. The browser measures the theme's three pictures once, and on a wide screen their phone and desktop versions together, since the page's width picks one; each text colour, the designer's own included, is then drawn in the closest darker or lighter shade that reads there (`sectionTextCtx` in `lib/invitation/render.ts`, `readableShade` in `lib/pageTone.ts`). A colour under 2 to 1 (001's pale yellow names) takes the theme's main colour on that background instead. The hue and the pictures stay as the theme designed them, with no tint. On a picture too varied for any shade (theme 003's brown watercolour) the text is white on the app's soft dark tint. Most original themes write at 2.5 to 4 to 1, so their golds and browns come out a little darker on light bands and lighter on dark ones. A text with no colour of its own starts from the colour the theme uses most on that background.

Buttons keep the theme's text colour and take the closest shade of the button's colour it reads on. Text the original fades (labels, addresses, answers) is at full strength. A host's grey hints are faded to 80%, so they read at about 3 to 1 or better and still look like hints.

The host's own page text colour stays as picked, with the existing tint behind it. The same tint goes behind text on a photo the host chose.

Cards (FAQ, accommodation) take the theme's fill, and their texts a shade that reads on it. With no fill of their own they go dark under light text, so white never sits on half-transparent white.

Space a theme pulls in with a negative margin is kept up to 14px. The feed's blocks are sized differently, and a longer pull made texts overlap.

## Cover

The theme's title style and the pictures around its frame (the floral divider) come with the theme switch: `feedCover.data.titleStyle` (new, optional) and theme pictures in the cover's elements. The event's title is drawn in that style under the frame. A title with one " & " takes three lines, as in the original. The words don't change. The "&" keeps the theme's own style and the space around it: `feedCover.data.joinerStyle` (new, optional).

The cover sits on the slot of the theme's first section. The feed's frame gets it as a part (`FeedTopParts.cover`), so a plain feed doesn't load the invitation's drawing code.

## Bride and groom

Each partner can hold the theme's frame: `coupleProfiles.data.partnerA.frame` and `partnerB.frame` (new, optional: frame id, scale, animation), set by the theme switch. The photo is drawn in it, centred. Guests see a frame only with a photo. One partner per row on phones.

## A baptism's parents, godparents and a wedding's sponsors

Baptism themes frame the parents' photos, and name the godparents under a drawing. The theme switch gives the parents' section those frames (`parentsPhoto.data.parentA.frame` and `parentB.frame`, new, optional) and that background, and the godparents' section the drawing (`decoration`, existing) and its background. An event with a bride and groom section gives them the frames instead. The sponsors take the title style and the drawing of the theme's own sponsors. A new theme always replaces the last one's drawings and frames.

Names without photos are listed one under the other.

## Places

The ceremony has the theme's church drawing and the reception its own, each with the place's name, address and map button. One shared venue is one place, with the church drawing and the sentence above.

## Schedule

A straight list: the time, a round icon and the name, in the theme's own style (`feedModule.data.titleStyle` and `programStyle`, new, optional). The icon goes by the session's name, as in the original, else a church for the ceremony and a plate for the reception. Now, the place, the RSVP button and Add to calendar stay. Elsewhere the schedule keeps its timeline.

## Wishbook, music and the other tool blocks

No white card: a full-width band on the theme's background with the theme's font and button. Wishes keep their own small cards.

## Hosts and guests

- The host sees the existing grey hints in empty fields on the page too, not only in edit mode. Guests, and the host previewing as a guest, don't.
- A new event's dress code starts with no colours, so guests see none until the host picks some.

## Backend

`accountHolder`, `titleStyle`, `joinerStyle`, `programStyle` and `frame` are optional fields in `invitation-document.schema.json`. The signed-out feed (`PublicFeedDto`) also sends the event's `createdAt`, so a signed-out guest gets the same look as a member; without it the page is drawn as an older event. No migration. The backend goes first: it refuses unknown fields.

## Still different from the original

- A baptism's original opens on a drawing with the name, and has the baby's photo under the text. Ours has the event's photo in the theme's frame on the cover.
- Text and button colours are shades that read (see Readable text).
- The parents of a wedding, wishbook, music and Add to calendar have no original.
- No "Made with love" line at the end.

## Not here

- The admin's theme screens (piece D) still show a theme's feed the old way: their sample event is dated July 2026.
- Moving or zooming a partner's photo inside its frame.
