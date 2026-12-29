# Storywall invitation designs: specs for the designer’s agent

> A copy of https://claude.ai/artifact/RDQpxMNJQFivtUUMCLb1LP, taken on 29 December 2026. Change the document first, then this file.

A Storywall design is a web page in a zip file, with no code in it. The app fills the page with each event’s names, dates, texts and photos, and plays the movement. One design serves hundreds of events, so nothing in it may belong to one family.

This is format 1. The first design built to these rules was tried on real phones in December 2026. The upload check follows them. When a rule changes, this document changes with it, so read it again before each new design.

## The ten rules

1. **One `<section>` per part of the invitation**, marked with `data-section`.
2. **Every word sits in a marked place.** Words anywhere else block publishing.
3. **No code.** No scripts, no `onclick`, no forms, no iframes. Movement is CSS plus the marks in this document.
4. **Nothing from outside the zip.** No web fonts, no links, no pictures from other addresses.
5. **Every section stands alone.** Hosts reorder, hide and add sections, so a section can’t depend on its neighbour.
6. **Phone first.** Design at 390 px wide, check at 360 px, then at 1280 px.
7. **Anything that can be tapped is a `<button>`.**
8. **Everything is visible and readable without movement.**
9. **Your own words come in Greek and English.**
10. **Every picture has a description in Greek and English.**

## What hosts do with your design

A design behaves like every other Save my date theme in the app. Hosts keep all their usual tools, so expect each of these:

| The host can | So your design must |
|---|---|
| Type over any text, in any length | Let every text wrap and grow |
| Change one text’s font, size, colour, alignment, bold, italic or letter spacing | Never use `!important`, and never fix the height of a text’s box |
| Pick another pair of fonts for the whole invitation | Use only the font variables, never a font’s name |
| Add, hide, move or delete any section except the cover | Look right with any section above or below another |
| Add photos, empty space and link buttons inside a section | Leave room for them, see *The app’s own parts* |
| Drag a section taller | Fill the extra height with background |
| Switch to another design and back | Nothing: their texts and photos stay |

## The zip file

```text
circus.zip
├── index.html      one <section> per part of the invitation
├── design.json     details, texts and picture descriptions
├── img/            all pictures
└── design-kit.js   your preview, thrown away at upload
```

- Styles go in `<style>` blocks inside `index.html`, or in `.css` files next to it.
- Any other file blocks the upload. The ones Windows and macOS add by themselves are ignored. The zip can be 10 MB at most.
- File names: small Latin letters, digits, `-` and `_`.
- The only script tag allowed is `<script src="design-kit.js"></script>`, as the last line of the page.

**design-kit.js** is our checker and preview. We will send it as soon as the first part of the system is built. Until then, write a small one of your own that fills the places with the sample event from *Real content* and sets the marks and the two font variables the app sets. It never ships, so it can be rough.

### Pictures

| Rule | Limit |
|---|---|
| Format | WebP. PNG and JPEG also work. SVG drawings go inside the page, not in files |
| One picture | 5 MB and 4096 px at most. Aim under 80 KB |
| All pictures together | 6 MB at most. Aim under 3 MB |
| How many | 120 at most |
| Size | About three times as wide as it shows on a phone 390 px wide, and no larger. A phone keeps every picture open at its full size: one of 1100 × 1300 px takes 5.5 MB of its memory |
| Movement inside the file | None. Animated pictures can’t be paused |
| Words inside the picture | None. They can’t be translated, edited or read aloud |

The circus has 66 pictures and weighs 1.4 MB. Its page has 323 elements and 222 style rules. The limits are 2,000 elements, 100 levels deep, 1,500 rules, 300 movements, 500 letters for one text of your own, and 300 KB for the page and its styles together. Long drawings inside the page use that up first.

## design.json

An example with every field:

```json
{
    "format": 1,
    "name": "Τσίρκο",
    "eventTypes": ["BAPTISM"],
    "fonts": { "title": "Playpen Sans", "body": "Playpen Sans" },
    "colors": {
        "text": "#4a2a22",
        "primary": "#c43a2c",
        "secondary": "#ffd257",
        "buttonBg": "#c43a2c",
        "buttonText": "#ffffff",
        "page": "#bfe4f1"
    },
    "card": { "picture": "img/card.webp", "color": "#bfe4f1" },
    "opening": {
        "id": "curtain",
        "pictures": { "curtain": "img/curtain.webp", "trim": "img/flags.webp" },
        "text": { "el": "Κυρίες, κύριοι και παιδιά…", "en": "Ladies, gentlemen and children…" }
    },
    "texts": {
        "countdown": {
            "heading": { "el": "Η παράσταση αρχίζει σε", "en": "The show starts in" }
        }
    },
    "labels": {
        "tiger": { "el": "Τίγρης, πηδάει", "en": "Tiger, jumps" }
    },
    "pictures": {
        "img/card.webp": { "el": "Τίγρης πάνω σε τύμπανο", "en": "Tiger on a drum" },
        "img/curtain.webp": { "el": "Κόκκινη κουρτίνα", "en": "Red curtain" },
        "img/flags.webp": { "el": "Σημαιάκια", "en": "Bunting" },
        "img/tiger.webp": { "el": "Τίγρης", "en": "Tiger" }
    }
}
```

| Field | Needed | What it is |
|---|---|---|
| `format` | Yes | Always `1` |
| `name` | Yes | The name hosts see. One name for both languages |
| `eventTypes` | Yes | One, in a list. A design takes a single event type for now: `WEDDING`, `BAPTISM`, `BIRTHDAY`, `BABY_SHOWER`, `GENDER_REVEAL` |
| `fonts` | Yes | The title and body font, by their names in Storywall’s font library. Send a new font to us first. It needs Greek letters and a licence for websites |
| `colors` | Yes | Six colours as `#rrggbb`. The app dresses its own parts with them: the RSVP form, buttons, sections you don’t draw, and the Social Feed page |
| `card` | Yes | A square picture, 800 × 800 px, that hosts see when they choose a theme, and the colour behind it |
| `opening` | No | The curtain the guest taps to enter. `curtain` is one half, drawn as the left side and mirrored on the right. `trim` hangs along the top. A short text on the curtain is optional, and hosts can’t change it. The app adds a line that says to tap, and a Skip button, in your primary colour on your secondary one |
| `texts` | Yes | Your own words, per section. Hosts can change every one |
| `labels` | If anything can be tapped | Names of tappable things, for people who use a screen reader. Hosts don’t see them |
| `pictures` | Yes | What each picture in the zip shows, in a few words |

- `text` on `page`, and `buttonText` on `buttonBg`, need a contrast of at least 4.5 to 1.
- `page` is also the colour of a thin row above the cover that holds the app’s own buttons. Let the top of the cover flow out of it.
- Write descriptions of what is in the picture: “Tiger on a drum”, never “image” or “photo”.

## Sections

Each `<section data-section="…">` draws one kind of section the host can have. The names below are the only ones. Use each name once.

**Must** places are required when you draw the section. **May** places are optional. *List* means the places repeat inside `data-each`, see *Places*.

### In every design

| Section | What it is | Must | May |
|---|---|---|---|
| `cover` | The first screen | `title`, `date` | `time`, `place`, photo, app `rsvp-link` |
| `rsvp` | Will you come? | app `rsvp` |  |
| `plain` | Any section you don’t draw yourself, today’s and future ones | app `content` |  |

### Draw these for your event types

What you leave out still works: the app draws it inside your `plain` section, in your colours and fonts. The more you draw, the better the invitation.

| Section | What it is | Event types | Must | May |
|---|---|---|---|---|
| `invitation` | The invitation text | All | `text` |  |
| `date` | The date | All | `date`, app `calendar` | `weekday`, `day`, `month`, `year`, `time` |
| `countdown` | Time left | All | `days` | `hours`, `minutes`, `seconds`, `daysLabel`, `hoursLabel`, `minutesLabel`, `secondsLabel` |
| `schedule` | The day’s schedule | All | List `items`: `title`, app `session-reply`. Outside the list: app `calendar` | In the list: `time`, `place`, `day` |
| `places` | Where it happens | All | List `items`: `name`, `sessions`, app `map` | In the list: `address` |
| `photos` | Up to 10 photos | All | List `items`: photo | app `scroll-buttons` |
| `photo` | One large photo | All | photo |  |
| `wishes` | Guests’ wishes | All | List `items`: `text`. Outside the list: apps `wish-form`, `wish-links` | In the list: `author` |
| `gift` | Bank details for a gift | Wedding, baptism, baby shower, gender reveal | app `gift-details` |  |
| `stay` | Places to stay | All | List `items`: `name`, app `links` | `subtitle`. In the list: `address` |
| `faq` | Questions and answers | All | List `items`: `question`, `answer` |  |
| `contact` | How to reach the hosts | All | List `people`: app `links` | In the list: `name` |
| `baby` | The baby | Baptism | `name` | `message`, photo |
| `parents` | One or two parents | Baptism | List `people`: `name` | In the list: `label`, photo |
| `godparents` | Up to 20 people | Baptism | List `people`: `name` | In the list: photo |
| `names` | The couple’s names, large | Wedding | `first`, `second` |  |
| `couple` | The couple, one by one | Wedding | List `people`: `name` | In the list: `role`, `familyLabel`, `family`, photo |
| `sponsors` | Best man, maid of honour. Up to 20 people | Wedding | List `people`: `name` | In the list: photo |
| `story` | Two short stories: how they met, the proposal | Wedding | List `items`: `title`, `text` | In the list: `subtitle` |
| `dress-code` | What to wear | Wedding | `note`, list `colors` |  |
| `game` | A small game. Only a design can bring it | All | The play area, app `game-start`, `result` | `score`, `seconds` |

Every section except `plain` may also have:

- `heading`: the section’s title. Your words, and the host can change them.
- Any other text of your own, by a name you choose, such as `hint`. See `texts` in *design.json*.
- app `extras`: where the photos, link buttons and empty space the host adds will go. Without it they go at the end of the section.

### Rules for sections

1. **Any order.** The order in your file is only a suggestion for new events. Hosts change it.
2. **Any background.** Each section brings its own. Don’t count on the one above or below.
3. **No outer margin** on a section. Use padding.
4. **Painted edges.** Each section lies over the one before it. Its background may reach up to 80 px above its own top edge. So keep the lowest 80 px of every section free of text and buttons.
5. **Nothing sticks out at the sides.** The app cuts the page there.
6. **Full width.** A section is as wide as the page. Give its content a `max-width`, so it holds together on a computer.
7. **Taller than you planned.** The host can stretch a section. Let the background fill it.
8. **The cover’s last 80 px** are under the app’s bar on phones. Keep the names, date and anything to tap above them.

## Places

A place is an empty element the app fills. Everything a guest reads or sees of the event comes through one.

| Mark | What goes there |
|---|---|
| `data-text="name"` | A text: the event’s, the host’s, or one of your own from `texts` |
| `data-photo="photo"` | One of the host’s photos. Always the word `photo` |
| `data-each="people"` | A list. Its `data-item` children repeat |
| `data-app="map"` | A part the app draws itself |
| `data-if="photo"` | Keeps this element only when that text, photo or list has something |
| `data-unless="photo"` | Keeps this element only when it has nothing |

A place or a list stands inside its section, never on the `<section>` itself.

### Texts

```html
<h2 data-text="heading"></h2>
<p class="hint" data-text="hint"></p>
```

- Leave the element empty. Letters, digits or signs in the page itself block publishing, and so do letters or digits in a style’s `content`. For a sign such as ♥, use `content` on `::before` or `::after`.
- **An empty text isn’t drawn, and neither is its element.** If there is a frame around it, put `data-if` on the frame.
- Line breaks the host types are kept.
- Use `h2` for section headings and one `h1`, the cover’s `title`.
- Your own words must be in `design.json`, in Greek and English, under the section’s name.
- Write Greek words in small letters and let `text-transform: uppercase` make capitals, so accents come out right.

### Photos

```html
<div class="portrait" data-photo="photo"></div>
<div class="portrait drawing" data-unless="photo"><img src="img/tent.webp"></div>
```

- Give the element a size and a shape. The app puts the photo inside and fills it, with the crop the host chose.
- Photos come tall, wide and square. Use `aspect-ratio` on the element.
- Many events have no photos. Always draw something with `data-unless`, or leave the space out.

### Lists

```html
<div class="cast" data-each="people">
    <div class="card tiger" data-item><b data-text="name"></b></div>
    <div class="card horse" data-item><b data-text="name"></b></div>
</div>
```

- Only `data-item` elements sit directly inside `data-each`. Put everything else outside it. A list can’t stand inside another list.
- One `data-item` is the look of every item. With several looks, the first item gets the first look, the second gets the second, and after the last look it starts again. Every look needs all the Must places of its list. The app puts a space between two items.
- In `parents`, `couple` and `story` each of the two keeps its own look. Guests may see only the second one, and then in the second look.
- In `couple` either of the two can come first, and both can be brides or grooms. So draw no look for a bride or for a groom, such as a veil or a bow tie. `role` says who each one is.
- Inside a `data-item` only the places of that list work. A text of your own from `texts` stands outside the list.
- In `places`, `data-item="ceremony"`, `data-item="welcome"` and `data-item="reception"` are the looks for those places. Always add one plain `data-item` for any other place.
- The app sets two numbers you can use in styles: `--i` on each item, from 0, and `--count` on the list.
- A list can hold one item or its most: 20 people, 50 questions, 30 places to stay, 12 colours, 10 photos, 5 wishes. The schedule has no set limit. Try 12.
- Write the texts of an item in the order a person would say them. A screen reader follows the page, not the place your styles give them.

| List | Extra |
|---|---|
| `items` in `schedule` | `day` has a value only on the first item of each day, and only when there are several days. The item happening now has `data-now` |
| `colors` in `dress-code` | Leave the item empty. Each one gets its colour as `--item-color`. Use `background: var(--item-color)` |
| `people` in `couple` | `familyLabel` is a word such as “Family”. Guests see it only when `family` has something |
| `items` in `story` | Guests don’t see a story until the host writes something in it. One can have titles and no `text` |
| `items` in `wishes` | A wish that was just sent comes first, in your last look. It has `data-new` until its movement ends, and doesn’t also appear. A row cuts what leaves it, so the row must reach as far as the wish flies. Limit long ones with `-webkit-line-clamp` |
| `items` in `places` | `sessions` is what happens there, such as “Baptism”. It can be empty |

### The app’s own parts

Forms, links and anything that saves or opens something is drawn by the app. You decide where it goes and how it is dressed.

| `data-app` | Where | What it draws |
|---|---|---|
| `rsvp` | `rsvp` | The whole reply: the reply-by date, the form, the thanks, the closed message |
| `rsvp-link` | `cover` | A button that leads to the reply |
| `session-reply` | `schedule`, in each item | A reply button, for sessions that ask for one |
| `calendar` | `date`, `schedule` | Add to calendar |
| `map` | `places`, in each item | The map button |
| `links` | `stay`, `contact`, in each item | Phone, email, website, map and social icons |
| `gift-details` | `gift` | Account holder, bank, IBAN and a copy button |
| `wish-form` | `wishes` | A field and a send button, for guests. Hosts don’t get it |
| `wish-links` | `wishes` | Links to all wishes and to recording a voice wish |
| `game-start` | `game` | The start button, with your texts `start` and `again` |
| `scroll-buttons` | Any section with `data-scroll` | Previous and next |
| `extras` | Any section except `plain` | Photos, link buttons, empty space and texts the host added |
| `content` | `plain` | The whole section |

- Leave the element empty, and leave it room to grow. The RSVP form gets long when the event has several parts to reply to.
- A part with nothing to show isn’t drawn. A place without a map link has no map button.
- Put `data-app` on a `div` of its own. It can’t stand on or inside a `p`, a heading or a `button`.

You dress them by name:

```css
.reply [data-part="form"] { background: #fffdf7; border-radius: 28px; padding: 22px; }
.reply [data-part="button"] { background: #c43a2c; color: #fff; border-radius: 999px; }
.reply [data-part="choice"][data-selected] { background: #ffd257; color: #4a2a22; }
```

| `data-part` | What it is |
|---|---|
| `form` | The box around a form |
| `label` | Words over a field |
| `field` | A field to type in |
| `choice` | A yes or no answer. The chosen one has `data-selected` |
| `button` | A button |
| `link` | A text link |
| `icon` | A round icon, for contact links |
| `photo` | A photo the host added |
| `message` | A thank you, an error, a note |

On these you may set colours, background, border, corners, shadow, fonts and padding, also with `:hover`, `:active`, `:focus-visible` and `:disabled`. Nothing else: no size, position, display, opacity or transform. Keep the contrast at 4.5 to 1.

| `data-app` | The parts in it |
|---|---|
| `rsvp` | One `form` around everything, with `label`, `field`, `choice` and `button`. The reply-by date, the errors and the thanks are each a `message` in it |
| `rsvp-link`, `map`, `game-start` | One `button` |
| `calendar` | A `label` and four `button`, one per calendar |
| `links` | In `stay`, a `link` for the phone and one for the email, and a `button` for the website and one for the map. In `contact`, one `icon` per way to reach someone |
| `content` | No named parts. The app draws the whole section, in your colours and fonts |
| `scroll-buttons` | Two `button`, each with an arrow |
| `gift-details` | A `message` per line, and a `button` that copies the IBAN |
| `wish-form` | A `form` with a `label`, a `field` and a `button`. What became of the wish is a `message` |

- **A part can’t move.** To make a button sink when it is pressed, move the element around it: `.go:active { transform: translateY(4px); }`. Where a part has several buttons, give the pressed one `border-top: 4px solid transparent`, `background-clip: padding-box` and 4 px less padding below.
- **The chosen answer** has a border, a light tint and dark words from the app. If you dress `choice`, dress `choice` with `[data-selected]` too, with a `color` beside its `background`.
- **A button that is off** is faded, and answers neither `:hover` nor `:active`.
- **The keyboard’s focus** is a white and black ring that the app draws. Only on a `field` can you draw your own, with `:focus-visible` and a `box-shadow`.

## Page and styles

### The page

| Allowed |  |
|---|---|
| Tags | `section` `div` `span` `p` `h1` `h2` `h3` `h4` `b` `strong` `i` `em` `small` `br` `ul` `ol` `li` `figure` `figcaption` `button` `img` |
| Drawing tags | `svg` `g` `path` `circle` `ellipse` `line` `polyline` `polygon` `rect`, with their usual drawing attributes |
| Attributes | `class`, `id`, `style`, `src` on `img`, and the `data-` marks in this document |

Everything else blocks publishing: scripts, `on…` attributes, `form`, `input`, `a`, `iframe`, `video`, `audio`, `canvas`, `link` to another address, and any `data-` mark that isn’t in this document. For your own variants use a class.

- Leave out `alt`, `width`, `height`, `role` and `aria-…`. The app adds them from `design.json` and from the pictures.
- Everything sits inside a `<section>`. Nothing is drawn from outside one. The html and body tags take only lang.
- A picture that is only decoration gets `data-decor`. It still needs its description in `design.json`. Every `svg` gets either `data-decor` or `data-label`.
- What drawing programs add to an `svg` by themselves, `xmlns`, `version`, `xml:space` and `clip-rule`, is ignored. One attribute, such as the `d` of a path, holds at most 4,000 characters.
- Sizes in the attributes of an `svg` are plain numbers, `px`, `em` or `%`. `rem`, `vw` and `vh` block publishing there.

### Styles that work

Colours, gradients, sizes, spacing, grid, flex, absolute and relative positions, masks, `clip-path`, filters, blend modes, shadows, transforms, transitions, `@keyframes`, variables, `calc()`, `min()`, `max()`, `clamp()`, `::before`, `::after`, `:has()`, `:is()`, `:not()`, `:nth-child()`.

`@media` works with a width, such as `(max-width: 600px)` or `(600px <= width <= 900px)`, with `(hover: hover)` or with `(prefers-reduced-motion: reduce)`. Use one of the three at a time, without a comma.

### Styles that block publishing

| Not allowed | Do this instead |
|---|---|
| `position: fixed` or `sticky` | `absolute` inside the section |
| `!important` | A stronger selector. The host’s own text styles must win |
| A font’s name | `var(--title-font)` or `var(--body-font)`. Hosts can change the pair |
| A value for `--title-font` or `--body-font` | Set the two in `design-kit.js` for your preview. In the app, the app sets them |
| `rem` | `px`, `em` or `vw`. In the app, `rem` would follow the app’s page |
| `-webkit-text-fill-color` | `color: transparent` with `background-clip: text`, so a colour the host picks still wins |
| `@font-face`, `@import`, `@layer`, `@container`, `@supports`, `@property` | Leave them out |
| `@keyframes` inside `@media` | Two movements with different names, chosen by the `animation` rule inside `@media` |
| Rules nested inside other rules | Flat rules |
| `url(…)` to anything but `img/…` | Put the picture in `img/` |
| `attr()`, or words in `content`, `quotes`, `list-style` or a variable | A place. Quoted names for a grid go straight in `grid-template-areas`, not in a variable |
| `cursor` pictures | The normal cursor |
| A grid style whose numbers come to more than 120, also through a variable or a sum | Fewer lines. 24 columns are fine |
| Variables that hold other variables, until one style comes to more than 10,000 characters or all of them to more than 300,000 | Shorter values. A shadow of five layers may be used hundreds of times |

### How styles are read

- Every rule applies only inside your design. `body`, `html` and `:root` mean the design’s outer box. Put your variables there.
- `vw` and `@media` widths follow the width of the invitation, not of the window. `vh` and `svh` follow the height of the screen. Use heights only on the cover, and always as `min-height`.
- Browser defaults are cleared. No tag brings a margin, padding, border, bullets, bold, italic or size of its own, so set what you need. The first five lines of the small design below do the same on your own page. Keep them first, and what you see is what the app draws.
- `z-index` counts only inside its own section. A blend mode mixes only with what is in its own section.
- Rules without a class, such as `h2 { … }`, work, but never reach inside the app’s own parts.
- Inline `style="…"` follows the same rules. It is handy for a variable on one element.
- Nothing shows outside your design. It is cut at its sides, 80 px above its first section, and at the end of its last one. Any section can be the last, so nothing important may hang below one.
- `:hover` on a picture does nothing, because the mouse goes through pictures. Put it on the button or box around the picture.
- `touch-action` does nothing, and neither does `overscroll-behavior` up and down. A finger always scrolls the page.
- Each `button` of yours gets a white and black ring when the keyboard reaches it. Never take it away with `outline: none`. If you draw another one, it needs a light and a dark line too, so it shows on any background.

### Text styles

- Set size, colour and spacing on the element that has `data-text`, or on something around it. The host’s choices are written on that element itself and must win.
- Sizes in `px`, or `clamp()` with `vw`. Body text at least 16 px, small notes at least 13 px.
- Line height as a number, such as `1.4`. Hosts change text sizes, and a height in `px` would cut the letters.
- Never `white-space: nowrap`, a fixed `height`, or `overflow: hidden` on a text, except a line limit on wishes.
- Text over a picture needs a contrast of 4.5 to 1 everywhere it can sit, or a panel behind it. Large letters, from 24 px or from 19 px in bold, need 3 to 1.
- Anything that lies over a text needs `data-decor`. Without it, a host can’t tap the text to change it.

## Movement and interactions

You write the movement as `@keyframes`. The app decides when it plays, by setting a mark on the element. Your styles react to the mark.

| You write | The app sets | When |
|---|---|---|
| `data-on-tap="jump"` on a `button` | `data-play="jump"`, until its movements end | On tap, Enter or Space. A tap while it still moves starts again only what is already over |
| `data-on-seen="jump"` | `data-play="jump"`, once | The first time it is nearly all on screen. In the reply also once more, after a guest’s yes |
| `data-appear="pop"` | `data-seen`, and it stays | When a fifth of it is on screen. Until then the app hides it |
| `data-box` on a `button`, `data-box-inside` on what opens | `data-open` on both | Each tap opens or closes |
| `data-letters` with `data-text` | A `data-letter` element per letter, each with `--i` | Always |
| `data-fit` with `data-text` | A smaller size, down to half, until the longest word fits | Always |
| `data-scroll` | Swipe, arrow keys and `scroll-buttons` | Always |
| `data-burst="stars"` | Small stars fly out, in the design’s colours. See Stars and specks | When the element plays, opens, arrives or is tapped in the game |
| `data-burst="dust"` on a `section` | Gold specks drift over it | While it is on screen |
| `data-game="tap"` | The game | See below |

The names in quotes, such as `jump` and `pop`, are yours. If you need something this table can’t do, ask us. Don’t work around it: a new kind of interaction is built once in the app, and then every design can use it.

**Names that block publishing.** Never name a movement after a colour, such as `gold` or `snow`, or after a word that styles already use, such as `left`, `center`, `linear`, `reverse`, `both` or `infinite`. The app couldn’t tell the two apart. `gold-shine` and `snow-fall` are fine.

### Tap and first look

```html
<button class="tiger" data-on-tap="jump" data-on-seen="jump" data-label="tiger">
    <img class="tiger-body" src="img/tiger.webp">
    <img class="tiger-head" src="img/thead.webp" data-decor>
</button>
```

```css
.tiger[data-play="jump"] .tiger-body { animation: tiger-jump 0.8s ease-in-out; }
.tiger[data-play="jump"] .tiger-head { animation: tiger-nod 0.8s ease-in-out; }
@keyframes tiger-jump {
    30% { transform: translateY(-26%) scale(0.92, 1.12); }
    60% { transform: scale(1.16, 0.78); }
}
@keyframes tiger-nod {
    30% { transform: translateY(-53%); }
}
```

Everything that moves together goes inside the button. To move something elsewhere in the section, use `:has()`: `.scene:has(.tiger[data-play="jump"]) .dust { … }`.

**A second tap.** A tap while it still moves starts again only the movements that are already over, with their stars. The rest goes on and ends when it would have.

**Something that also appears** keeps its arrival in the `animation` list of every later rule. Without it, the arrival plays again after each tap:

```css
.tiger[data-seen] { animation: pop 0.6s ease-out both; }
.tiger[data-play="jump"] { animation: pop 0.6s ease-out both, tiger-jump 0.8s ease-in-out; }
```

**Something that always moves and hurries after a tap,** such as a carousel, gets a second endless movement that waits. A new speed on the first one would make it jump:

```css
.horses { animation: ride 6s linear infinite, hurry 2s linear infinite; animation-play-state: running, paused; }
.carousel[data-play="faster"] { animation: rock 2.6s ease-in-out; }
.carousel[data-play="faster"] .horses { animation-play-state: running; }
@keyframes ride { to { transform: translateX(-600px); } }
@keyframes hurry { to { translate: -600px 0; } }
@keyframes rock { 25% { transform: rotate(-2deg); } 75% { transform: rotate(2deg); } }
```

The two move with different properties, `transform` and `translate`, or only one of them would count. Endless movements don’t keep the mark on, so here `rock` says how long the horses hurry.

### Appearing

```css
.card[data-appear="pop"][data-seen] { animation: pop 0.6s ease-out both; }
@keyframes pop {
    from { transform: scale(0.6) rotate(-5deg); opacity: 0; }
}
```

Never hide it yourself with `opacity: 0`. If the app’s scripts don’t load, it would stay hidden. To move a whole group in, such as a train, put `data-appear` on the group and animate its children from `[data-seen]`. On the cover, movements start when the guest opens the curtain. Without a curtain, what is already on the screen when the page loads shows at once.

In a row that scrolls sideways, `data-appear` goes on the row, never on the items that stop in it. The browser follows items that move, so nobody would see them arrive.

### Opening a box

```html
<button class="box" data-box data-label="gift" data-burst="stars"><img src="img/gift.webp"></button>
<div class="inside" data-box-inside><div data-app="gift-details"></div></div>
```

A `data-box` opens the `data-box-inside` in the same `data-item`, or else in the same section. Closed, the inside takes no space. Animate it from `[data-open]`. Use the same pair for questions and answers in `faq`.

- Two boxes in the same section, outside a list, would open together. Put each in its own `data-item`.
- A second box inside the `data-box-inside` can close it. The one that opens it stands outside.
- Stars fly when it opens, not when it closes.

### Side scroll

Put `data-scroll` on the element that scrolls and give it `overflow-x: auto`. Let the next item show a little at the edge, so guests see there is more. Add `<div data-app="scroll-buttons"></div>` in the same section for people with a mouse.

- Write `overflow-x: auto`, never `overflow: auto`. The second one also catches swipes up and down.
- With `scroll-snap-align` on the items, the arrows go from one item to the next. Without it, they go by most of the width.
- The row cuts what leaves it, above and below too. Give it padding for whatever moves in it.

### Letters and sizes

```css
.name [data-letter] { display: inline-block; animation: wave 1.6s ease-in-out calc(var(--i) * 0.1s) infinite alternate; }
@keyframes wave { to { transform: translateY(-8%); } }
```

- A letter moves only with `display: inline-block`.
- `--i` counts through the whole text. `:nth-child` starts again at every word.
- `data-fit` is for headings, names and short words inside a picture of a fixed size. A `span` with it gets a line of its own.
- **A countdown jumps** when its font has a narrow 1 and a wide 8, as many do. Give the seconds `data-letters`, and each letter a `min-width` as wide as the widest. No `data-fit` on the seconds: they would be measured again every second.

### Stars and specks

Set these on the element with `data-burst`, or on something around it:

| Variable | What it sets | Without it |
|---|---|---|
| `--burst-1` to `--burst-5` | The stars’ colours | Your `primary`, `secondary` and `buttonBg` |
| `--burst-count` | How many, from 1 to 60 | 20 after a tap or from a box, 34 for something that appears, 9 for a tap in the game, 30 at its end |
| `--burst-y` | How far down the element they start, such as `80%` | `45%` |
| `--burst-delay` | How long they wait after a tap or the arrival of a wish, such as `1.1s` for a hat that has to land first | None after a tap. A wish throws them when it has arrived |

- Something with `data-appear` throws its stars when its movement has ended.
- The specks are gold in every design.

### The game

```html
<section data-section="game">
    <h2 data-text="heading"></h2>
    <div class="sky" data-game="tap" data-seconds="20">
        <button class="balloon" data-item data-label="balloon" data-burst="stars"><img src="img/b0.webp"></button>
        <button class="balloon" data-item data-label="balloon" data-burst="stars"><img src="img/b1.webp"></button>
    </div>
    <p data-if="playing"><span data-text="score"></span> <span data-text="seconds"></span></p>
    <p data-text="result"></p>
    <div data-app="game-start"></div>
</section>
```

```css
.sky { position: relative; height: 430px; overflow: clip; }
.balloon {
    position: absolute; width: 79px;
    left: calc(var(--x) * (100% - 79px));
    top: calc(var(--y) * (100% - 100px));
    animation: rise var(--time) linear both;
}
@keyframes rise {
    from { transform: translateY(130px); }
    to { transform: translateY(-590px); }
}
```

- Each `data-item` is one look. The app adds copies, sets `--x` (0 to 1, left to right), `--y` (1 at the bottom) and `--time`, such as `3200ms`, on each, and removes it when it is tapped or its movement ends.
- For guests with animations off, each one stands still for two seconds at the height `--y` says. For everyone else `--y` is 1.
- The play area is always there, so it can’t have a `data-if` or `data-unless`, and nothing around it can. Put the score, the result and the start button beside it, all in one box.
- `data-seconds` is how long a game lasts, from 5 to 60.
- It cuts with `overflow: clip`. The keyboard would move one with `hidden`.
- `data-burst` on a look is for each tap, and on the play area for the end of the game. A look has no `data-appear`.
- `score` and `seconds` are numbers. `playing` is true during a game. The start button isn’t drawn while one runs.
- The section needs these texts: `start`, `again`, `result`, `resultOne` for exactly one, and `record`. `result` and `record` hold `{n}`, which becomes the number.
- Two more texts are optional. `newRecord` takes the place of `record` when the guest has just beaten their best. `scoreWordOne` takes the place of a `scoreWord` you put beside the score, for exactly one: “1 balloon”, not “1 balloons”.
- Three more are optional: `newRecord`, said in place of `record` when a guest beats their best, `scoreWord` for a word beside the score, such as “balloons”, and `scoreWordOne`, which takes its place at exactly one.

### Rules for all movement

1. **Write the resting look first.** Without any animation, everything must be visible, in place and readable. That is what guests with animations off see, and what hosts see while editing. The start of a movement goes in the keyframes only.
2. **Move only `transform`, `translate`, `rotate`, `scale` and `opacity`.** Anything else is slow on phones and gives a warning.
3. **Movement that never stops** is fine for small things, such as a swaying flag. The app pauses it off screen.
4. **Nothing flashes** more than three times a second.
5. **Movements after a tap** last under 3 seconds. Appearing takes under 2 seconds.
6. **Tappable things** are at least 44 × 44 px, are `button` elements, and have a `data-label` when they hold no text.
7. **Never put information only behind a tap,** except in a box that clearly opens.

## Real content

A design that looks perfect with one short name can break with the next family’s. The upload draws every design with five sample events, at 360, 390 and 1280 px, and reports what doesn’t fit. Test with the same ones.

| Sample | What it has |
|---|---|
| Short names | Ευάγγελος. Two parents, two godparents, one place, three schedule items |
| Long names | Κωνσταντίνος-Αλέξανδρος and Μαρία-Χριστίνα. Family names such as Παπαδημητρακοπούλου. Three places with long addresses |
| No photos | No host photo anywhere |
| Long schedule | 12 items over two days, 20 godparents, 20 questions |
| English | Everything in English |

For a wedding, use the same five with a couple, their families, best men, both stories and a dress code of five colours.

In every sample the host has also:

- made one text 1.5 times larger and centred it,
- picked another pair of fonts,
- added a photo, a link button and empty space inside a section,
- stretched one section 200 px taller,
- moved sections into another order.

### Where designs usually break

| Case | What to do |
|---|---|
| One very long name on the cover | `data-fit`, and allow two or three lines |
| Two names, joined with “&” or “και” | Never count on one word. The title is whatever the host wrote |
| Only the first name in `names` | Put what stands between the two in `data-if="second"` |
| One godparent, or five | Centre the list and let it wrap. Don’t draw a fixed pair |
| One parent, or one of the couple | Each look must look finished alone |
| No photo | `data-unless="photo"` with a drawing |
| No time, place, message or label | It disappears. Check the space around it |
| A place without sessions, or without an address | The same |
| A wish of 300 letters | A line limit. A tap opens the full wish |
| No wishes yet | Guests see the form alone, hosts not even that. Draw no frame that looks empty |
| 12 schedule items | A side scroll, or a list that grows down. Never a fixed picture with four spots |
| No date yet | The countdown section isn’t drawn. The cover stays complete |

### Two languages

- The app shows your words in the guest’s language. The host’s words show as written.
- Greek runs longer than English. Leave about a third more room than the English needs.
- Dates arrive already written out, in Greek or in English: «Σάββατο 12 Ιουνίου 2027».
- Never build a sentence from two places. Word order differs.
- Greek quotation marks are «», and the Greek question mark is “;”.
- In Greek, the person who holds the event is «διοργανωτής».

## A complete small design

It has the three required sections and two more. It follows every rule here and was tested with short names, long names and no photos, at 360, 390 and 1280 px. Real designs draw many more sections. Start from this shape.

### index.html

```html
<!doctype html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Ήλιος</title>
<style>
/* Keep these five lines first: the app starts from the same place. */
*, ::before, ::after { box-sizing: border-box; border: 0 solid; }
* { margin: 0; padding: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; text-align: inherit; list-style: none; }
html { font: 16px/1.5 var(--body-font); }
img { vertical-align: middle; }
button { appearance: none; cursor: pointer; }

:root { --sky: #cfeaf5; --paper: #fffdf7; --sun: #ffd257; }
body { color: #4a2a22; font: 17px/1.5 var(--body-font); text-align: center; }
h1, h2 { font-family: var(--title-font); line-height: 1.2; text-wrap: balance; }
h1 { font-size: clamp(40px, 13vw, 84px); }
h2 { font-size: clamp(28px, 8vw, 44px); margin-bottom: 24px; }

.part { padding: 64px 20px 110px; background: var(--sky); }
.part.light { background: var(--paper); }
.inner { max-width: 680px; margin: 0 auto; }

.cover { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; min-height: 100svh; }
.sun { width: min(46vw, 220px); }
.sun img { width: 100%; }
.sun[data-play="spin"] img { animation: spin 1.2s ease-in-out; }

.cast { display: flex; flex-wrap: wrap; justify-content: center; gap: 28px 20px; }
.card { width: 150px; }
.card[data-seen] { animation: pop 0.6s ease-out both; }
.portrait { width: 130px; aspect-ratio: 1; margin: 0 auto 10px; border-radius: 50%; overflow: hidden; background: var(--paper); }
.portrait.drawing { display: grid; place-items: center; }
.portrait.drawing img { width: 80%; }
.name { font-weight: 700; }
.small { font-size: 14px; }

.reply [data-part="form"] { background: #ffffff; border-radius: 28px; padding: 22px; }
.reply [data-part="choice"][data-selected] { background: var(--sun); color: #4a2a22; }
[data-part="button"] { border-radius: 999px; }

@keyframes spin { to { transform: rotate(360deg); } }
@keyframes pop { from { transform: scale(0.6) rotate(-5deg); opacity: 0; } }
</style>
</head>
<body>

<section data-section="cover" class="part cover">
    <button class="sun" data-on-tap="spin" data-label="sun" data-burst="stars"><img src="img/sun.webp"></button>
    <h1 data-text="title" data-fit></h1>
    <p><span data-text="date"></span> <span data-text="time"></span></p>
    <p data-text="place"></p>
    <div data-app="rsvp-link"></div>
</section>

<section data-section="invitation" class="part light">
    <div class="inner">
        <p data-text="text"></p>
        <div data-app="extras"></div>
    </div>
</section>

<section data-section="parents" class="part">
    <div class="inner">
        <h2 data-text="heading"></h2>
        <div class="cast" data-each="people">
            <div class="card" data-item data-appear="pop">
                <div class="portrait" data-photo="photo"></div>
                <div class="portrait drawing" data-unless="photo"><img src="img/cloud.webp" data-decor></div>
                <p class="small" data-text="label"></p>
                <p class="name" data-text="name" data-fit></p>
            </div>
        </div>
        <div data-app="extras"></div>
    </div>
</section>

<section data-section="rsvp" class="part light reply">
    <div class="inner">
        <h2 data-text="heading"></h2>
        <div data-app="rsvp"></div>
        <div data-app="extras"></div>
    </div>
</section>

<section data-section="plain" class="part">
    <div class="inner" data-app="content"></div>
</section>

<script src="design-kit.js"></script>
</body>
</html>
```

### design.json

```json
{
    "format": 1,
    "name": "Ήλιος",
    "eventTypes": ["BAPTISM"],
    "fonts": { "title": "Comfortaa", "body": "Comfortaa" },
    "colors": {
        "text": "#4a2a22",
        "primary": "#b5362a",
        "secondary": "#ffd257",
        "buttonBg": "#b5362a",
        "buttonText": "#ffffff",
        "page": "#cfeaf5"
    },
    "card": { "picture": "img/card.webp", "color": "#cfeaf5" },
    "texts": {
        "parents": { "heading": { "el": "Οι γονείς", "en": "The parents" } },
        "rsvp": { "heading": { "el": "Θα έρθετε;", "en": "Will you come?" } }
    },
    "labels": {
        "sun": { "el": "Ήλιος, γυρίζει", "en": "Sun, spins" }
    },
    "pictures": {
        "img/card.webp": { "el": "Ήλιος σε γαλάζιο ουρανό", "en": "Sun in a blue sky" },
        "img/sun.webp": { "el": "Ήλιος", "en": "Sun" },
        "img/cloud.webp": { "el": "Σύννεφο", "en": "Cloud" }
    }
}
```

## Turning a finished page into a design

For a page that already works as a web page with its own code, such as the circus:

1. **Match the sections.** Give each part of the page one name from *Sections*. A part that shows two of them, such as parents and godparents together, becomes two sections with the same background.
2. **Replace every word with a place.** The event’s words come from the app. Your own go to `design.json`, in both languages.
3. **Replace words drawn as pictures.** A name made of letter pictures becomes `data-text="title"` with `data-letters` and `data-fit`.
4. **Rewrite scripted movement as `@keyframes`.** One list of poses is one `@keyframes`. Timing in CSS applies between two poses, not to the whole movement, so look at each one again.
5. **Replace the forms** with `rsvp`, `wish-form` and `gift-details`, and dress them with `data-part`.
6. **Replace the page’s own links and floating buttons.** The app’s bar already leads to the reply.
7. **Move what follows the whole page,** such as drifting dust, to `data-burst="dust"` on the sections that need it.
8. **Draw `plain`,** and then the sections the page never had: `photo`, `faq`, `stay`, `contact`.
9. **Delete all scripts** and go through the checklist.

## Checklist before you send it

**Files**

- [ ] `index.html`, `design.json` and `img/` only, and `design-kit.js` if you use it
- [ ] Every picture in `img/` is used and has a description in Greek and English
- [ ] All pictures together are under 3 MB

**Sections and places**

- [ ] `cover`, `rsvp` and `plain` are there, and as many as possible of the others for your event types
- [ ] Every Must place is there, in the right place
- [ ] No loose words anywhere in the page or in the styles
- [ ] Every text of your own is in Greek and English
- [ ] Each section looks right after any other one, and its lowest 80 px are free

**Styles**

- [ ] No script, no outside address, no `fixed` or `sticky`, no `!important`, no font names
- [ ] Every text wraps. Nothing has a fixed height around a text
- [ ] Contrast is 4.5 to 1 for every text, and 3 to 1 for large letters

**Movement**

- [ ] With all animations off, everything is visible and in place
- [ ] Everything tappable is a `button` of at least 44 × 44 px with a name
- [ ] Only `transform`, `translate`, `rotate`, `scale` and `opacity` move

**Tried out**

- [ ] All five sample events at 360, 390 and 1280 px
- [ ] One text made larger, another pair of fonts, a photo and a button added in a section, one section stretched
- [ ] On a real phone

## What isn’t possible yet

- Graduations, and the public pages where visitors choose an invitation before signing in
- Captions under album photos
- Recording a voice wish inside the design. The link opens the page for it
- Sound, video, and code of your own
- Colours the host can change
