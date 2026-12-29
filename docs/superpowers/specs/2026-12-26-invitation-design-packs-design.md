# Invitation designs uploaded in admin

Date: 2026-12-26, changed 2026-12-27. Status: approved for planning on 27 December 2026 («Write the plan»). The words in [Copy](#copy-for-approval) are not approved yet. Corrected the same day where a trial build of the proof showed the code to be different.

- Plans: `docs/superpowers/plans/2026-12-27-invitation-designs.md` (how the parts fit), `docs/superpowers/plans/2026-12-27-invitation-designs-proof.md` (the proof)
- Plain-language report: https://claude.ai/artifact/N797SNTnkZgcpTMiEjNxvf
- The file format, written for the designer's agent: https://claude.ai/artifact/RDQpxMNJQFivtUUMCLb1LP. It and this spec must always say the same. Where they differ, that is a bug.

The co-founder makes invitation designs with Claude as web pages, such as [the circus](https://claude.ai/artifact/QrtqoTUBd6h3FMRRTwPXoM). One release builds a system that takes such a page as a zip file in admin and shows it as a real invitation. After that, a new design needs no release.

Target: the release after next, with the circus as the first design.

## Decided on 26 December 2026

| Topic | Decision |
|---|---|
| Free in every design | Pictures, layout, styles and movement |
| Needs one release, then free for all | A new kind of interaction, a new kind of section |
| Hosts change | Texts, headings, photos, which sections show and their order |
| Stays the designer's | Colours, backgrounds, drawings |
| Who publishes | The co-founder, already an admin. No new role |
| Headings | Each design brings its own in Greek and English. The host can edit them, and a heading the host changed stays when the design changes |
| Extras in the first version | Curtain opening, wishes as balloons, balloon game, gift box that opens |
| Selling | Included with the invitation. No payments work |
| Wishes | Today's rule: hosts see all, a guest sees only their own |
| Updating a published design | Events using it get the new version. One button goes back |
| How it feels for hosts | The same as today's Save my date themes, only more impressive. See [The same as today's themes](#the-same-as-todays-themes) |

## Decided on 27 December 2026

| Topic | Decision |
|---|---|
| Game | Picking a design that has a game adds the game section, if the event has none. It is held until Save like the rest of the pick, and the host can hide or remove it |
| Opening | An event whose host never chose an opening gets the design's own, whenever the event was made. A host who chose one, or none, keeps that |
| Left out of the first version, with tickets | Designs on the public invitation pages (KAN-358), designs for graduations (KAN-359), captions on album photos (KAN-360), recording a voice wish inside the design (KAN-361) |
| New wording | Nothing in [Copy](#copy-for-approval) ships before the owner says yes to it |

## Words used here

- **Design**: what hosts choose, for example the circus.
- **Version**: one upload of a design. One version at most is live.
- **Pack**: the compiled form of a version, stored and drawn by the app.
- **Place**: a spot in the design that the app fills, such as the event's title.
- **Painted theme**: today's kind of Save my date theme. Nothing about them changes.

## The same as today's themes

A design is a theme to the host: the same picker, the same page, the same edit mode, the same undo and Save. This table is what "the same" means, and each row has a test.

| In the editor today | On a design |
|---|---|
| Tap a text and type. Grey hints in empty ones | The same |
| The text's bar: font, size, colour, alignment, bold, italic, letter spacing, capitals, line height, space above and below | The same. It is stored in `textStyles` as today and drawn on top of the design's own style |
| Font pairs in the Theme sheet | The same. A design may only name its fonts as `var(--title-font)` and `var(--body-font)`, so a pair replaces both |
| Solid colour in the Theme sheet | The same: it is another choice instead of a theme |
| Move, hide, delete, undo, redo, "who sees it" | The same |
| Add section, with its small pictures | The same list. The pictures are drawn in the design's look |
| Photo, empty space, link button and text inside a section | The same. They go where the design marks `extras`, or at the end of the section |
| Dragging a section taller | The same. It sets the section's smallest height |
| Photos: add, change, move, zoom, remove | The same |
| The pencil's sheet: lists, dates, places, people, links, photos | The same |
| The pencil's sheet: settings that pick a layout or a box style (gallery layout, date layout, number style, schedule style, frames) | Shown for sections drawn with `plain`. Left out where the design draws the section itself, because that layout is the design |
| Section colours and background | Off for every theme today (`FEED_SECTION_COLORS`). They stay off |
| Setup wizard | The same steps on the same page. None of today's steps only picks a style, so none is skipped |
| Changing theme | The same rules. See [Hosts](#hosts) |

Every section a host can add today works on a design from the first day. The design may draw it in its own way. If it doesn't, the app's section is drawn in the design's colours and fonts (`plain`). A section can't be missing.

## The file the designer makes

```
circus.zip
├── index.html      one <section> per part of the invitation
├── design.json     details, texts and picture descriptions
├── img/            pictures
└── design-kit.js   the designer's preview, ignored at upload
```

Styles go in `<style>` blocks or in `.css` files next to `index.html`. Any other file is refused, except the ones Windows and macOS add by themselves (`Thumbs.db`, `.DS_Store`, `__MACOSX`).

### design.json

```json
{
    "format": 1,
    "name": "Τσίρκο",
    "eventTypes": ["BAPTISM", "BIRTHDAY"],
    "fonts": { "title": "Playpen Sans", "body": "Playpen Sans" },
    "colors": { "text": "#4a2a22", "primary": "#c43a2c", "secondary": "#ffd257", "buttonBg": "#c43a2c", "buttonText": "#ffffff", "page": "#bfe4f1" },
    "card": { "picture": "img/card.webp", "color": "#bfe4f1" },
    "opening": { "id": "curtain", "pictures": { "curtain": "img/curtain.webp", "trim": "img/flags.webp" }, "text": { "el": "Κυρίες, κύριοι και παιδιά…", "en": "Ladies, gentlemen and children…" } },
    "texts": { "countdown": { "heading": { "el": "Η παράσταση αρχίζει σε", "en": "The show starts in" } } },
    "labels": { "elephant": { "el": "Ελέφαντας, πηδάει", "en": "Elephant, jumps" } },
    "pictures": { "img/elephant.webp": { "el": "Ελέφαντας", "en": "Elephant" } }
}
```

- `fonts` are names from our Save my date font library. Admin already adds fonts there without a release. The circus's Playpen Sans has Greek letters and has to be added. As it comes it is over the library's 500 KB, so it is cut to Latin and Greek first. The library names one weight per font today, so a font with all its weights in one file needs a small change there (see [Storage](#storage)).
- `colors` dress what the app draws itself: the RSVP form, buttons, the plain section and Social Feed's top.
- `opening.text` is an optional short line on the curtain. Hosts can't edit it.
- `card` is the square picture hosts see when they choose a theme, and the colour behind it.
- `texts` are the design's own words. Hosts can edit all of them.
- `labels` name things that can be tapped, for screen readers. Hosts don't edit them.
- `pictures` describes every picture. A picture that is only decoration is marked `data-decor` on the page: it keeps its description, and screen readers skip it.
- `eventTypes`: WEDDING, BAPTISM, BIRTHDAY, BABY_SHOWER or GENDER_REVEAL.

### index.html

```html
<section data-section="parents">
    <h2 data-text="heading"></h2>
    <p data-text="hint"></p>
    <div class="cast" data-each="people">
        <div class="card" data-item data-appear="pop">
            <button class="tiger" data-on-tap="jump" data-label="tiger">
                <img class="body" src="img/tiger.webp">
                <img class="head" src="img/tiger-head.webp">
            </button>
            <b data-text="name"></b><span data-text="label"></span>
        </div>
        <div class="card" data-item data-appear="pop">…horse…</div>
    </div>
</section>
```

| Mark | Meaning |
|---|---|
| `data-section="…"` | Which part of the invitation this is. See the table below |
| `data-text="…"` | A text goes here: the event's, the host's, or one from `texts` in `design.json` |
| `data-photo="…"` | One of the host's photos goes here |
| `data-each="…"` | Repeats for every person, schedule item, place, photo, question, colour or wish. Only `data-item` elements sit directly inside. The app sets `--count` on it, and `--i` on each item |
| `data-item` | One look inside `data-each`. With several, item 1 gets the first look, item 2 the second, and so on, starting again after the last. `data-item="ceremony"` is used for the item of that kind |
| `data-app="…"` | The app draws its own part here: `rsvp`, `rsvp-link`, `session-reply`, `calendar`, `map`, `links`, `gift-details`, `wish-form`, `wish-links`, `game-start`, `scroll-buttons`, `extras`, `content` |
| `data-if="…"` / `data-unless="…"` | Drawn only with, or only without, that text, photo or list |
| `data-on-tap`, `data-on-seen`, `data-appear`, `data-scroll`, `data-box`, `data-game`, `data-letters`, `data-fit`, `data-burst` | Interactions. See [Interactions](#interactions) |
| `data-label="…"`, `data-decor` | Name for screen readers, or decoration |

All words come from places. Loose text in the page, or letters or digits in a style's `content`, blocks publishing: it could be neither translated nor edited. A sign such as ♥ goes in `content`.

An element with an empty text or photo isn't drawn for guests. `data-if` removes what is around it. The host's line breaks are kept. The only script tag allowed is `<script src="design-kit.js"></script>`, and it is thrown away.

### What each section offers

| `data-section` | Section in the app | Must have | May have |
|---|---|---|---|
| `cover` | `feedCover` | `title`, `date` | `time`, `place`, photo, app `rsvp-link` |
| `invitation` | `invitation` | `text` | |
| `date` | `date` | `date`, app `calendar` | `weekday`, `day`, `month`, `year`, `time` |
| `countdown` | `countdown` | `days` | `hours`, `minutes`, `seconds`, and `daysLabel`, `hoursLabel`, `minutesLabel`, `secondsLabel` |
| `baby` | `baby` | `name` | `message`, photo |
| `parents` | `parentsPhoto` | `people`: `name` | `label`, photo |
| `godparents` | `godparents` | `people`: `name` | photo |
| `names` | `coupleNames` | `first`, `second` | |
| `couple` | `coupleProfiles` | `people`: `name` | `role`, `familyLabel`, `family`, photo |
| `sponsors` | `weddingSponsors` | `people`: `name` | photo |
| `story` | `ourStoryProposal` | `items`: `title`, `text` | `subtitle` |
| `schedule` | Schedule block | `items`: `title`, app `session-reply`. App `calendar` | `time`, `place`, `day` |
| `places` | `locations` | `items`: `name`, `sessions`, app `map` | `address` |
| `photos` | `gallery` | `items`: photo | app `scroll-buttons` |
| `photo` | `photo` | photo | |
| `dress-code` | `dressCode` | `note`, `colors` | |
| `stay` | `accommodation` | `items`: `name`, app `links` | `address`, `subtitle` |
| `faq` | `faq` | `items`: `question`, `answer` | |
| `contact` | `contact`, `coupleContact` | `people`: app `links` | `name` |
| `gift` | `gift` | app `gift-details` | |
| `wishes` | Wishbook block | `items`: `text`. Apps `wish-form`, `wish-links` | `author` |
| `rsvp` | `feedRsvp` | app `rsvp` | |
| `game` | new `game` section | the play area, app `game-start`, `result` | `score`, `seconds` |
| `plain` | Every other section, today's and future ones | app `content` | |

- Every section except `plain` may also have a `heading`, any texts of its own from `design.json`, and the app part `extras`.
- A schedule item under way has `data-now`. `day` has a value on the first item of each day, when there are several days. `colors` items get their colour as `--item-color`.
- The app part `rsvp` brings the reply-by date, the form, the thanks and the closed message. The heading is the design's.
- `game` needs the texts `start`, `again`, `result`, `resultOne` and `record`. While a game runs, the condition `playing` is true and `game-start` isn't drawn.
- `plain` draws the empty section, playlist, boy or girl, quiz, wishlist, vendors and the older types some events still have.
- `cover`, `rsvp` and `plain` are required. The upload refuses a design without the first two. One without `plain` goes through until the circus has its own (KAN-371): what it doesn't draw stands on the page itself. Any other section left out is drawn with `plain`, except `game`, which only a design can draw. The report lists the sections of its event types that a design leaves to `plain`.
- This table is data in the code (`lib/designs/contract.ts`), one entry per section. A new entry is a release.
- **Nothing a host wrote is lost.** A photo or a link the design has no place for stays saved and returns with a design that has one. The report lists those places as warnings.

### What styles may do

Allowed: colours, sizes, fonts, grid and flex, absolute and relative positions, masks, filters, transforms, transitions, `@keyframes`, and `@media` on width, `(hover: hover)` or `(prefers-reduced-motion: reduce)`. Fonts only as `var(--title-font)` and `var(--body-font)`. Inline `style` follows the same rules.

Refused:

- `position: fixed` and `sticky`
- `@import`, `@font-face` and any other at-rule
- any address except the design's own pictures
- `!important`, because a host's own text styles must win
- a font's name
- selectors that begin outside the design, and nested rules
- `rem`, which would follow the app's page, and `-webkit-text-fill-color`, which would win over a colour the host picks
- a grid whose plain numbers add up to more than 120, and variables that come to more than 10,000 characters in one style or 300,000 in all once they are written out: a phone never finishes them. The report names the variable
- a list inside a list, which would draw everybody again for everybody

**Edges.** Each section lies over the one before it, and is cut at the sides of the page. Its background may reach up to 80 px above its own top, for painted edges like the circus's. The whole design is cut at its sides, at its bottom and 80 px above its first section, so it can't cover the app's bars or what stands around it. `z-index` counts only inside a section. So the lowest 80 px of every section hold no text and nothing to tap. Sections have no outer margin.

The app's parts are dressed through fixed names, for example `[data-part="button"]`: `form`, `label`, `field`, `choice`, `button`, `link`, `icon`, `photo` and `message`. The chosen `choice` has `data-selected`. Only colours, backgrounds, borders, corners, shadows, fonts and inner spacing can be set on them, so a design can't hide or cover a form.

## Checking and compiling

`lib/designs/compile/` turns the zip into a pack plus a report. Two places use the same code: admin, at upload, and the designer's kit. It runs in the browser and never runs anything from the file: the page is read with `DOMParser`, styles with `css-tree`, the zip with `fflate`. Both libraries are new, and neither is loaded by hosts or guests.

What compiling does:

| In the file | In the pack | Why |
|---|---|---|
| Tags and attributes | A tree of allowed elements only | React draws it, so there is no raw HTML |
| Classes, ids, keyframe names | The same names with a `dz-` prefix | `card` or `hidden` can't meet a class of the app. The classes the app itself gives inside a design start with `dz_`, so a designer's `frame` or `star` can't meet those either. Variables of the design get `--my-`, so `--time` or `--x` of its own never meets one the app sets. When it is drawn, every rule and movement also carries the pack's `id`, made from its content, so two designs on one page never mix |
| A mark in a selector, such as `[data-text="name"]` | A class | A text keeps only its class while the host types in it |
| `h2`, `*` and other selectors without a class | Match only elements with the class `dz`, through `:where()`, which keeps their strength | The design's styles never touch the app's forms inside it |
| `:root`, `html`, `body` | The design's own outer element | |
| `url(img/x.webp)` | `var(--p12)`, a picture number | No address is ever stored in styles, and a section's pictures load only when it is near |
| `vw`, width in `@media` | Container units and container queries | Right on every page width and in admin's phone preview |
| `vh`, `svh` | A height the page sets | The same |
| `prefers-reduced-motion` rules | Rules for the still state | The app decides when to be still |
| Pictures | An id made from the file's own content, plus width and height | Versions share equal pictures, no version can overwrite another's, and the page doesn't jump while loading |

Tags allowed: `section div span p h1 h2 h3 h4 b strong i em small br ul ol li figure figcaption button img svg g path circle ellipse line polyline polygon rect`.

Limits: 10 MB zip, 120 pictures, 5 MB and 4096 px per picture (as today), 6 MB of pictures in total, 2,000 elements, 1,500 style rules, 300 KB pack. The circus has 66 pictures (1.4 MB), 323 elements and 222 rules.

The pack's shape is a strict zod schema in `lib/designs/format.ts`, exported to JSON Schema for the server as the document's is today (`scripts/save-my-date/export-json-schema.ts`).

### The report

Errors block publishing. Warnings don't. Each line names the section and the problem, and one button copies the whole report for Claude.

The first group is found by reading the file. The second is measured by drawing the design with five sample events, at 360, 390 and 1280 px, in admin:

- **Samples:** short names, two long names, no photos, 12 schedule items, English. All sections are on, with an added photo, link button and empty space, a text the host made larger, and another font pair.
- **Contrast** is estimated from the colours and pictures behind sampled points of each text. It is a warning only.

All lines are in [Copy](#copy-for-approval).

## Drawing an invitation

The feed's top already takes a set of drawing functions, `FeedTopParts` (plain feed, invitation look, edit mode). A design adds one more set.

| Part | Job |
|---|---|
| `lib/designs/format.ts` | The pack's schema and types |
| `lib/designs/contract.ts` | The sections table above, where each text is stored, and which sheet groups pick a layout |
| `lib/designs/values.ts` | The value of every place, from the event, the document and the design's texts |
| `lib/designs/styles.ts` | Style rules to CSS text, checked again |
| `components/designs/DesignRoot.tsx` | Outer element, styles, still and pause states. It stands in a frame of its own, which is what widths are measured by |
| `components/designs/DesignSection.tsx`, `DesignNode.tsx` | One section, one element |
| `components/designs/parts/` | The app's parts |
| `lib/designs/runtime/`, `hooks/useDesignRuntime.ts` | Interactions |
| `components/feed/layout/FeedDesignTop.tsx` | `designParts(view)`, loaded only for an event with a design |

- `FeedTopView` gains `design`. `FeedTop` loads `FeedDesignTop` when there is one and the page is in Invitation mode.
- **Social Feed mode** keeps the app's own look, in the design's colours and fonts.
- **Signed out**, the page draws the same design. Locks of members-only sections stay the app's. The date row the app draws under the cover is left out, because every design's cover has the date.
- **Width.** Sections run the full width of the page. The design sets the width of its content.
- **Order** comes from the host's document, never from the design's page.
- **Empty sections** follow today's rules: hidden from guests, with hints for hosts.
- **Other readers of a theme.** These take colours and fonts from a theme's `design` today and keep working, because a design fills it (see [Storage](#storage)): `feedPageTheme.ts`, `pageTone.ts`, `themeFeed.ts`, `wizardThemePreview.ts`, `EventThemeScope.tsx`, `useHeldSlotTones.ts`, `useInvitationSetupDraft.ts`, `useInvitationSetupPicture.ts`, `useThemePreviewInvitation.ts`. The small pictures in Add section (`feedSectionPreview.ts`) draw the design's own section. The admin's theme feed editor (`ThemeFeedSurface.tsx`) isn't offered for designs.
- **The style reset** that made our circus test match goes into a layer of its own and applies only to elements with the class `dz`.
- **The app's own styles stay out.** The outer element doesn't carry `.smd-invitation`. The app's parts, added items and `plain` get it on a wrapper of their own. The app's rule that dims every button under the mouse leaves a design's buttons alone, because on a phone it stays after a tap.

### Texts and headings

A text's home:

1. A heading the section already stores keeps that field: `parentsTitle`, `godparentsTitle`, `countdown.label`, `gift.title`, `gallery.title`, and so on.
2. Every other design text is stored in a new optional field on the section, `texts`, by its name: `{ "texts": { "hint": "…" } }`. That covers the headings of the cover, RSVP, Schedule and Wishbook, which store none today.

What shows:

| Stored | Shown |
|---|---|
| Nothing | The design's words, in the viewer's language |
| The app's own starting words, in Greek or English | The same: the host never touched them |
| Anything else | What the host wrote, in every language |
| Empty | Nothing. The host removed it |

- The app's starting words in both languages are a small list in code, with a test that keeps it equal to the messages files. Earlier wordings found in git history are on it too.
- Changing design keeps all stored texts, so nothing else has to be done for "a heading the host changed stays". A painted theme shows the texts it has a field for. The rest wait, saved, for the next design.
- Text sizes, fonts and colours a host set go at the change, as at every change of theme today.
- Themes never bring headings into an event today: they come from the app's starting words (`createSection`) or from the host. That is why comparing with those words is enough.

### Edit mode

[The same as today's themes](#the-same-as-todays-themes) says what hosts can do. How it works on a design:

- A design's text is drawn on the design's own element, through the same `renderText` that `SectionText` uses, so tapping, typing, hints and the text's bar come with it. `SectionText` itself always adds the theme's font, colour and centring, which would overrule the design. `textStyles[path]`, only what the host set, is an inline style on that element. That is why `!important` is refused. `textStyles` also accepts the paths of `texts`.
- The fonts of a pair (`overrides.typographyPresetId`) set `--title-font` and `--body-font` on the design's outer element, as on painted themes.
- Added items are drawn with `InvitationElements`, in the `extras` place or after the section's last element.
- The pencil's sheet keeps every group for a `plain` section. For one the design draws, the contract lists the groups that only pick a layout, and those are left out.
- Everything is visible: the box is open, nothing waits to appear, letters are not split and the opening doesn't play. The game shows its start card.

## Interactions

Shared code, built once. A design chooses the pictures and the movement. Movements are the design's own `@keyframes`.

| Mark | What the app does | With a keyboard | With animations off |
|---|---|---|---|
| `data-on-tap="jump"` | Sets `data-play="jump"` on the element until its movements end. The design's styles say what moves. A tap while it moves starts again only what is over, with its stars, so the whole lasts no longer | A real button: Enter and Space | Nothing moves |
| `data-on-seen="jump"` | Plays the same movement once by itself, the first time the element is nearly all on screen. In the reply's section it plays again half a second after a guest says yes | Not needed | Nothing moves |
| `data-appear="pop"` | Keeps the element unseen until a fifth of it is on screen, then shows it and sets `data-seen`. On the cover it waits for the opening. On a page the server drew, what is on screen already shows at once, as with today's themes. The app hides it, not the design, so nothing stays hidden if interactions don't load | Not needed | Visible from the start |
| `data-scroll` | Side scroll by swipe, with the app's arrow buttons | Arrow keys | Jumps without gliding |
| `data-letters` | Splits a text into `data-letter` elements, each with its number in `--i`. Words don't break | Screen readers read the whole text | Whole text |
| `data-fit` | Makes a text smaller, down to half, until its longest word fits | Not needed | The same |
| Countdown | Fills days, hours, minutes and seconds from the event's date, by today's rules | Not needed | The same |
| `data-box` | A button that opens and closes the `data-box-inside` of the same item, or else of the same section. Both get `data-open`. Closed, the inside takes no space | Enter and Space, and it says open or closed | Opens at once |
| Wishes | Puts each wish in the design's look and adds a new one at the front, with `data-new` until its movement ends | Not needed | No flight |
| `data-game="tap"` | Its `data-item` looks rise, the guest taps as many as possible in `data-seconds`. Each gets `--x`, `--y` and `--time`, and goes when its movement ends or on tap. The best score stays on the device, per event. `{n}` in `result`, `resultOne` and `record` is the number. Optional: `newRecord` in place of `record` after a new best, `scoreWordOne` in place of `scoreWord` at exactly one | Each picture is a button | Pictures appear in place and go after two seconds |
| `data-burst="stars"` or `"dust"` | Stars fly out of the element when it plays, opens, arrives or is tapped in the game. Dust drifts over its section. Colours: `--burst-1` to `--burst-5`, else the design's | Not needed | None |

- **Pause.** Each section is watched. Off screen, all its movement stops. The circus has 29 movements that never end, so this is what keeps older phones smooth.
- **Wishes** can be long or voice only. The text is cut at the number of lines the design sets, and a tap opens the wishbook page. A voice wish shows the app's player. The number shown stays `FEED_WISH_CARDS` (5).
- **The wish form** is one field and a button, for guests who can write today, and saves through `useCreateWishbookEntry`. Hosts see no form, as today.
- **An unknown mark** is an upload error, so a file that needs something this site doesn't have can't be published on it. If the app is ever rolled back below a live design, the unknown mark does nothing and the rest is drawn.

### The curtain

A fifth opening, `curtain`, beside envelope, doors, bow and glass. It gets its pictures from the design, so it is offered only on designs that bring them. The design's choice is a default:

| Host's saved choice | Opening |
|---|---|
| An opening, or none | That. A saved curtain on a design without its pictures plays the envelope |
| Nothing saved | The design's, for older events too. Without one, today's rules |

It uses the shared opening layer: tap, Skip, once per device, and straight to the invitation if its pictures take over two seconds. The cover's `data-appear` movements start with the tap.

## Hosts

- **Choosing.** Designs appear beside painted themes in the event wizard and in the Theme sheet, for the event types they suit. Their card has a picture, a name, and a title font and colour, all in the list's answer, so no pack is loaded until one is picked.
- **Changing to a design** works like today's move to the plain wall (`planFeedWallSwitch`): every text, list and host photo stays, and the old theme's pictures, frames and text styles go. One difference: that move also drops a host's own photo from a theme's frame. Here it moves to a photo section in the same place. They have to: the server refuses a layout that holds another theme's pictures. Then the game is added, after the nearest section that precedes it in the design.
- **Going back to a painted theme** works as today. A design leaves nothing of its own in the layout except the game. That is hidden (`hiddenByTheme`) and returns with the next design that has one.
- **The game section.** Type `game`, no data of its own, one per event, offered under Add section only while the design has one. It needs Save my date, like the other invitation sections.

## Server

### Storage

A design is an `invitation_themes` row of a new kind, so the picker, status, order, pictures, audit and host layouts keep working on it.

| Table | Change |
|---|---|
| `invitation_themes` | `kind` (`PAINTED` or `PACK`, default `PAINTED`) and `live_version_id` |
| `invitation_theme_event_types` | New: theme and event type. Filled with today's one type per theme. Lists and checks read this table |
| `invitation_design_versions` | New: id, theme, number, pack, report, size, who and when, `published_at`. The original zip is not kept in the first version |
| `theme_fonts` | `variable`: the file holds every weight. Only then does the app offer it for all of them. False for fonts there today, so none changes its look |

One migration, numbered when it is written (V244 is next on staging today).

`design` on the row stays valid for readers that don't know packs. Publishing fills it with the design's colours and fonts on a plain page. An invitation page left open from before the release therefore shows a plain look until it is reloaded, or the default layout if the host has already saved `texts` or a game.

### Admin endpoints

Under `/api/admin/invitation-themes`, admins only, audited like today's.

| Call | Does |
|---|---|
| `POST /designs` | Creates a draft design: name, slug, event types |
| `POST /{id}/assets` (today's) | Uploads one picture. For a design the id must match the file as it arrives, before the server shrinks or rewrites it. One it already has is skipped |
| `POST /{id}/versions` | Stores a version: pack, report, zip |
| `GET /{id}/versions`, `GET /{id}/versions/{version}`, `GET …/file` | List, one pack with its pictures, the original zip |
| `POST /{id}/versions/{version}/publish` | Makes it live, under the theme's lock and revision check. Going back is the same call with an earlier version |
| `DELETE /{id}/versions/{version}` | Only a version that was never published. Its unshared pictures go too |

The server doesn't trust the browser. It checks the pack against the JSON Schema, that every picture exists, that the fonts are in the library, and that no style value holds an address, `<`, `{`, `}`, `;`, `@` or a backslash. It refuses to publish a version whose report has errors. Today's calls that write `design` and `document` (save, the feed editor's save, duplicate) are refused on a design: only publishing writes them.

### Host and guest answers

- `FeedLayoutDto` and `InvitationThemePublicDto` gain `pack`, read from the live version at every request. That is what makes an update, or going back, reach every event on its next load.
- `imageUrls` also lists the live version's pictures.
- `GET` of the theme list, and of one theme, gain `designs=true`. Without it, designs are left out of the list and answer 404 alone, so a page from before the release never offers one.
- The standalone editor's drafts can't start on a design or switch to one.
- **Public pages** (`/invitations`, `/{slug}/prosklitiria`, each theme's own page and the sitemap) don't ask for designs, and a design's own address there answers 404 (KAN-358).
- **Pictures in use:** every kept version's pictures count as used and can't be deleted.
- **Pictures as stencils** (`mask`, the circus's wet edge) need our own address, because browsers refuse them from storage that doesn't allow it. They go through a small route like the fonts' (`app/api/theme-fonts/…`), cached for good. All other pictures load as today.

### Rules

- `FeedLayoutRules`: `game` joins the paid types.
- Document schema: `texts` on a section, the `game` type, `curtain` as an opening.
- **Retired designs.** Today a host whose theme was hidden by an admin can't save their feed at all, because saving accepts only active themes (`EventFeedLayoutService.selectableTheme`). Saving will accept the event's current theme whatever its status. This also fixes it for painted themes.

## Admin

Save my date → Themes stays one list. Designs are rows in it with their own badge, and "Upload design" sits beside "New theme". The drawer edits name, event types, card picture and status, as today.

A design's page, `/admin/save-my-date/designs/{id}`, has three parts:

1. **Header:** name, status, Upload new version.
2. **Preview:** the design drawn in a phone or computer frame, with a choice of sample event, or one of the admin's own events. "Full screen" shows it alone, for looking on a real phone. It can't be an iframe, because our security rules forbid framing our own pages. That is why sizes are container units.
3. **Versions:** a table with number, date, who, size, problems and state, and Publish, Go back, Download and Delete.

Uploading: choose the zip → it is checked in the browser → the report → Save version uploads the missing pictures and the pack. A first upload fills name, event types and card picture from the file. Later uploads don't change them.

Publish asks for confirmation and says how many events use the design. The Go back button names the version it brings back.

Staging and production each keep their own designs. The same zip is uploaded to both.

## The designer's kit

- **`guide.md`:** the rules above, written for Claude to follow. It exists already, as the [document for the designer's agent](https://claude.ai/artifact/RDQpxMNJQFivtUUMCLb1LP), with a copy in `docs/designs/guide.md`. A test compares its sections table and its lists of marks with `contract.ts`, and compiles its example.
- **Starter page:** every section and interaction, in plain shapes.
- **`design-kit.js`:** the app's own compiler and drawing code in one file, built with esbuild from the same source (`scripts/designs/build-kit.ts`). In the designer's page it shows the report and the invitation with the five samples. What he sees is what the app draws. Forms are pictures that don't send.

They live in `docs/designs/` and are downloaded from the admin design page. A test fails when the kit is older than its source.

## Safety and failures

| If | Then |
|---|---|
| A file holds code, a form, a frame or an outside address | The compiler refuses it. The server and the drawing code check again |
| A host's text looks like HTML | It is text. Nothing from a pack or a host is drawn as raw HTML |
| A pack fails the check when drawn, or its format is newer than the app | The invitation shows in the plain look with all its content, and the error goes to Sentry |
| One section fails | That section is drawn with `plain`, the rest as designed |
| A picture doesn't load | Its description shows. Texts and forms don't depend on pictures |
| The live version is changed while a host edits | Their save works: the document doesn't mention versions |
| Interactions fail to load | Everything is visible and still. RSVP works |

A design can't read guests' data, send anything or reach outside the invitation.

## Speed

- Drawing code up to 25 KB compressed, loaded only for events with a design. Painted themes and the plain feed load nothing new.
- The cover's pictures load at once. Others load when their section is within two screens.
- Only `transform`, `translate`, `rotate`, `scale` and `opacity` may move without a warning.
- Goal on an older Android phone: no visible stutter while scrolling the circus.

## The circus

| In the page | Becomes | Work |
|---|---|---|
| Curtain | `curtain` opening | Two pictures in `design.json` |
| Cover | `cover` | The name is seven letter pictures today. It becomes real text with `data-letters` and `data-fit` |
| Poem | `invitation` | The host's text |
| Countdown | `countdown` | Marks |
| «Ο θίασός μας» | `parents`, then `godparents` | One block becomes two, with the same background. Tiger and horse, elephant and lion |
| Train | `schedule` | Four wagon looks that repeat |
| Church, party | `places` | `data-item="ceremony"` and `data-item="reception"` |
| Balloon game | `game` | Marks |
| Album, carousel | `photos` | No captions (KAN-360). The animals posing in it are replaced by the host's photos |
| Wishes | `wishes` | The app's form |
| Gift box | `gift` | `data-box` |
| Night scene | `rsvp` | The app's form |
| Floating «Θα έρθετε;» | Left out | The app's own bar leads to the reply |
| Not in the page | `plain`, and any of `photo`, `faq`, `stay`, `contact` he wants in the circus's look | To be drawn |

Its characters move by lists of poses in its script. They are rewritten once as `@keyframes`. Timing works a little differently there (per step, not over the whole movement), so the designer looks at each one afterwards. Nearly every picture also needs its description in two languages.

This work is done with Claude from the current page, and the designer approves the result.

## Copy for approval

The owner approved the admin words on 28 December 2026: they are in `messages/*.json`. The report's worded lines, the opening's name and what is only in later parts still need a yes.

Hosts and guests:

| Where | Greek | English |
|---|---|---|
| Opening's name | Αυλαία | Curtain |
| Game, in Add section | Παιχνίδι | Game |
| Game, for screen readers | Δευτερόλεπτα που απομένουν: {n} | Seconds left: {n} |
| Side scroll buttons | Προηγούμενο · Επόμενο | Previous · Next |

The wish form uses the wishbook page's words. A design's own words are the designer's, and publishing it approves them.

Admin:

| Where | Greek | English |
|---|---|---|
| Badge | Σχέδιο | Design |
| Buttons | Ανέβασμα σχεδίου · Νέα έκδοση · Δημοσίευση · Επιστροφή στην έκδοση {n} · Λήψη αρχείου · Διαγραφή · Αντιγραφή αναφοράς · Πλήρης οθόνη | Upload design · New version · Publish · Go back to version {n} · Download file · Delete · Copy report · Full screen |
| Headings | Προεπισκόπηση · Εκδόσεις · Αναφορά | Preview · Versions · Report |
| Version states | Πρόχειρη · Δημοσιευμένη · Παλιότερη | Draft · Live · Earlier |
| Report groups | Πρέπει να διορθωθούν · Καλό είναι να ελεγχθούν | Must be fixed · Worth checking |
| Samples | Σύντομα ονόματα · Μεγάλα ονόματα · Χωρίς φωτογραφίες · Μεγάλο πρόγραμμα · Αγγλικά | Short names · Long names · No photos · Long schedule · English |
| Publish, confirm | Να δημοσιευτεί η έκδοση {n}; Θα τη δουν {count} εκδηλώσεις. | Publish version {n}? {count} events will show it. |
| Delete, confirm | Να διαγραφεί η έκδοση {n}; Δεν μπορεί να αναιρεθεί. | Delete version {n}? This can't be undone. |

Report, must be fixed:

| Greek | English |
|---|---|
| Το αρχείο δεν διαβάζεται ως zip. | The file can't be read as a zip. |
| Λείπει το αρχείο {name}. | {name} is missing. |
| Λάθος στο design.json: {what}. | Mistake in design.json: {what}. |
| {section}: περιέχει κώδικα ({what}). | {section}: contains code ({what}). |
| {section}: φορτώνει κάτι από άλλη διεύθυνση ({what}). | {section}: loads something from another address ({what}). |
| {section}: δεν επιτρέπεται το {what}. | {section}: {what} is not allowed. |
| Λείπει η ενότητα {section}. | The {section} section is missing. |
| {section}: λείπει η θέση {place}. | {section}: the place {place} is missing. |
| {section}: κείμενο έξω από θέση («{text}»). | {section}: text outside a place (“{text}”). |
| {section}: το κείμενο {name} λείπει στα {language}. | {section}: the text {name} is missing in {language}. |
| Η εικόνα {name} δεν έχει περιγραφή στα {language}. | The picture {name} has no description in {language}. |
| Η εικόνα {name} λείπει ή δεν είναι WebP, PNG ή JPEG. | The picture {name} is missing or isn't WebP, PNG or JPEG. |
| Η εικόνα {name} είναι πάνω από 5 MB ή 4096 px. | The picture {name} is over 5 MB or 4096 px. |
| Οι εικόνες είναι {size} MB. Το όριο είναι 6 MB. | The pictures are {size} MB. The limit is 6 MB. |
| Η γραμματοσειρά {name} δεν είναι στη βιβλιοθήκη. | The font {name} isn't in the library. |
| {section}: άγνωστη κίνηση ή αλληλεπίδραση ({what}). | {section}: unknown movement or interaction ({what}). |
| Το σχέδιο είναι πολύ μεγάλο ({what}). | The design is too large ({what}). |

Report, worth checking:

| Greek | English |
|---|---|
| {section}: το κείμενο {name} δύσκολα διαβάζεται ({sample}). | {section}: the text {name} is hard to read ({sample}). |
| {section}: το κείμενο {name} κόβεται ή ξεχειλίζει ({sample}). | {section}: the text {name} is cut off or overflows ({sample}). |
| {section}: βγαίνει πιο φαρδιά από την οθόνη στα {width} px. | {section}: wider than the screen at {width} px. |
| {section}: δείχνει άδεια χωρίς φωτογραφίες. | {section}: looks empty without photos. |
| {section}: κάτι δεν φαίνεται όταν οι κινήσεις είναι κλειστές. | {section}: something is hidden when animations are off. |
| {section}: κίνηση που βαραίνει το κινητό ({what}). | {section}: movement that is heavy for phones ({what}). |
| Η εικόνα {name} κινείται μόνη της και δεν σταματά. | The picture {name} moves by itself and can't be paused. |
| Οι εικόνες είναι {size} MB. Καλύτερα κάτω από 3 MB. | The pictures are {size} MB. Under 3 MB is better. |
| {section}: δεν έχει θέση για {place}. Ό,τι έβαλε ο διοργανωτής εκεί δεν θα φαίνεται. | {section}: has no place for {place}. What the host added there won't show. |

## Tests and checks

- **Compiler (unit):** every line of the report from a small file that causes it. A set of hostile files: scripts, event attributes, `javascript:` links, SVG with code, styles that try to close the style tag, escaped characters, a zip with `../` paths and one that unpacks to far more than its size.
- **Containment (unit and browser):** a design that styles `*`, `button`, `input` and `body` leaves the RSVP form and the page around it unchanged.
- **Drawing (component):** each section with sample events, empty, signed out with locks, one failed section, an unknown mark, a newer format.
- **The same editor (component):** every row of [The same as today's themes](#the-same-as-todays-themes) on one designed section and one `plain` one, and every section of each event type's Add list on the circus.
- **Texts (unit):** the "what shows" table, in both languages, through painted → design → design → painted.
- **Interactions (component):** tap, keyboard, animations off, pause off screen, a game from start to record.
- **Looks:** the circus in our page against the original, all sections, still, Chrome and WebKit, 390 and 1280 px. The same method as our first test.
- **Stories with visual checks:** each circus section at a fixed moment, phone and computer. The starter's `plain` too.
- **Server (integration):** publish, update and go back while a layout exists, stale revision, hostile pack, pictures shared by versions, a host saving on a retired design, lists with and without `designs`.
- **By hand on staging:** the four points under "Finished when", on a real iPhone and an older Android.

**Finished when:**

1. The designer takes the circus from zip to a live invitation on staging, using only admin.
2. A second, different design goes in with no change to the app.
3. The circus is smooth on a real iPhone and an older Android phone.
4. A host's texts, photos and RSVPs survive a change of design, an update and going back.

## Order of work

Each part is its own PR into `staging`, with its own plan where it is large.

1. **Openings merged.** Built on `claude/kan-351-opening-choices`, 68 commits, with a small server branch, `claude/kan-348-invitation-opening`. On 27 December it conflicts with `staging` in `FeedPageContent.tsx`, `PublicFeedContent.tsx` and `useMyRoleSheet.ts`. The session that built it owns this. The proof doesn't wait for it.
2. **Proof.** «Ο θίασός μας» with the godparents, in a story and on a page for phones that production doesn't show: format, compiler and drawing for just that, everything moving, its text editable, the wet edge from our own address. The page gets a link by a temporary setting for its branch, because pull requests have no site. The owner and the designer look at it on real phones. **The rest waits for their yes.** If something fails here, this spec changes first.
3. **Format and drawing**, all sections (the stored shapes first, in a PR of their own, because the server checks against them), and the designer's checker (`design-kit.js`), which is the same code. He can then start on new designs while the rest is built.
4. **Server.** Storage, versions, rules and the retired theme fix.
5. **Interactions**, with the curtain.
6. **Admin.** Upload, report, preview, versions.
7. **Hosts.** Picker, texts and headings, edit mode, game section.
8. **Designer's kit, finished:** the starter page and the download in admin.
9. **The circus**, through admin on staging, then the second design.

Parts 3 and 4 can run side by side, then 5 to 8.

**Release day:** server, then app, then the font and the circus from admin. The first design is published only after the app is live. After that, a rollback of the app must keep reading `texts` and `game`, or those layouts fall back to the default one.

## Not in this version

- Code inside a design, sound, video
- Designs on the public pages with invitation designs (KAN-358), or for graduations (KAN-359)
- Captions on photos (KAN-360)
- Recording a voice wish inside a design (KAN-361). It opens the wishbook page
- Hosts changing a design's colours or drawings
- Copying a design from staging to production with a button
- A list of best scores among guests
- Uploaded designs in the standalone Save my date editor or in the demo
