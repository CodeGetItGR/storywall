# Invitation designs: the whole circus on the trial page. Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every section of the designer's circus page, drawn by the app from the designer's own files with sample details, on the same link as the trial of «Ο θίασός μας», so the owner and the designer can hold it next to the original.

**Why now:** The owner opened the trial link on 27 December 2026 and saw one section out of eleven. Their answer: "Build the whole circus". It comes before the phone trial of the first plan (its Tasks 13 and 14) and pulls forward the drawing halves of parts 3b and 5 of the overview.

**Architecture:** The same as the trial: the designer's page is read in the browser into a pack, React draws the pack, small runtime files start the movements. What is new: a section gets its *values* (texts, photo, list) and its *parts* (what the app draws itself: a form, a button) from whoever draws it, so the drawing code knows nothing about events. On the trial page both come from a sample event. Later parts feed the same shapes from the real one.

**Tech stack:** Next.js App Router, React 19, TypeScript, zod 4, css-tree 3.2.1, next-intl, vitest with Testing Library, Storybook. Nothing new is installed.

**Spec:** `docs/superpowers/specs/2026-12-26-invitation-design-packs-design.md`. The designer's side of every rule: `docs/designs/guide.md`. How the parts fit: `docs/superpowers/plans/2026-12-27-invitation-designs.md`.

**The original:** `scratchpad/original/src.html` (his page with its script), `scratchpad/designer-artifact/img/` (his pictures). It is the measure for everything drawn here.

**Ground rules (from `CLAUDE.md`):**

- Work only in this worktree, on branch `claude/invitation-design-packs`. One helper at a time.
- Stage files by name. Each commit message ends with the `Co-Authored-By` line. `git checkout -- AGENTS.md` before each commit.
- No word a person reads goes in unless it is in *Words* below and the owner has said yes to it in a popup.
- Nothing on the trial page sends or saves anything. No request leaves it apart from its own files.
- The branch is pushed after Task 4 and at the end, each time only once every check passes. No pull request.
- Existing invitations don't change. The only shared files touched are named in the tasks, and only get attributes.

## What this leaves out

Sections his page never had (`plain`, `photo`, `faq`, `stay`, `contact`, `date`, `baby`), `extras`, reading a real event, saving, uploading in admin, the host's editor for the new sections (`?edit=1` still types in the two family sections only), opening a photo large, links to all wishes, reply buttons on schedule items, and "once per device" for the curtain: on the trial page it plays on every visit, so it can be shown again. The floating «Θα έρθετε;» button stays out: the app's own bar leads to the reply.

## Shapes

Every task uses these names. Change one and you change it here first.

```ts
// lib/designs/contract.ts
export const DESIGN_SECTIONS = [
    'cover', 'invitation', 'countdown', 'parents', 'godparents', 'schedule', 'places', 'game', 'photos', 'wishes', 'gift', 'rsvp',
] as const;
export const APP_PARTS = [
    'rsvp', 'rsvp-link', 'session-reply', 'calendar', 'map', 'gift-details', 'wish-form', 'wish-links', 'game-start', 'scroll-buttons', 'extras',
] as const;
export type AppPart = (typeof APP_PARTS)[number];
export type Place = { kind: 'text' | 'app'; name: string } | { kind: 'photo'; name: 'photo' };
export type SectionRule = {
    must: readonly Place[];
    may: readonly Place[];
    // looks: the kinds a look can be for, as in data-item="ceremony".
    list?: { name: 'people' | 'items'; must: readonly Place[]; may: readonly Place[]; looks?: readonly string[] };
    // What data-if and data-unless may ask besides the section's places: "playing".
    flags?: readonly string[];
    // Texts of the design's own that the section can't do without.
    words?: readonly string[];
};
// What a style may dress in the app's own parts, by data-part.
export const PART_NAMES = ['form', 'label', 'field', 'choice', 'button', 'link', 'icon', 'photo', 'message'] as const;
```

| Section | Must | May | List |
|---|---|---|---|
| `cover` | texts `title`, `date` | texts `time`, `place`, photo, app `rsvp-link` | |
| `invitation` | text `text` | | |
| `countdown` | text `days` | texts `hours`, `minutes`, `seconds`, `daysLabel`, `hoursLabel`, `minutesLabel`, `secondsLabel` | |
| `parents` | | | `people`: must `name`, may `label`, photo |
| `godparents` | | | `people`: must `name`, may photo |
| `schedule` | app `calendar` | | `items`: must `title`, app `session-reply`, may `time`, `place`, `day` |
| `places` | | | `items`: must `name`, `sessions`, app `map`, may `address`. Looks `ceremony`, `welcome`, `reception` |
| `game` | app `game-start`, text `result` | texts `score`, `seconds` | Its looks stand in `data-game`. Flag `playing`. Words `start`, `again`, `result`, `resultOne`, `record` |
| `photos` | | | `items`: must photo |
| `wishes` | apps `wish-form`, `wish-links` | | `items`: must `text`, may `author` |
| `gift` | app `gift-details` | | |
| `rsvp` | app `rsvp` | | |

Every section may also have `heading`, texts of its own, app `extras`, and app `scroll-buttons` when it holds a `data-scroll`.

```ts
// lib/designs/values/types.ts
export type DesignText = { shown: string; path?: string }; // path: where it is saved. None: nobody can type in it.
export type DesignPhoto = { url: string; alt: string };
export type DesignItem = {
    id: string;
    texts: Record<string, DesignText>;
    photo?: DesignPhoto;
    kind?: string; // which look: "ceremony"
    now?: boolean; // data-now
    fresh?: boolean; // data-new
};
export type DesignValues = { texts: Record<string, DesignText>; photo?: DesignPhoto; items: DesignItem[]; flags?: readonly string[] };
// lib/designs/values/words.ts
export function ownTexts(words: Record<string, DesignWords>, lang: 'el' | 'en'): Record<string, DesignText>;

// components/designs/parts/parts.ts
// What the app draws in each data-app of a section. Null or missing: the element isn't drawn.
export type DesignParts = Partial<Record<AppPart, (item?: DesignItem) => ReactNode>>;

// components/designs/DesignSection.tsx
type DesignSectionProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    name: DesignSectionName;
    id: string;
    values: DesignValues;
    parts?: DesignParts;
    section?: DesignedSection; // the saved section, for texts a host types in
    lang: 'el' | 'en';
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
};
```

The overview planned `lists: Record<string, DesignItem[]>`. No section has two lists, so it is `items`.

## Words

The owner said yes to every line below in a popup on 27 December 2026, the sample bank details included, and to `newRecord` and `scoreWordOne` on 28 December. The designer's Greek is his own, unchanged. The English and the lines marked • are new.

| Where | Greek | English |
|---|---|---|
| Cover, own line `invite` | Σας προσκαλώ στη βάπτισή μου | You are invited to my baptism |
| Cover, the button to the reply • | Θα έρθετε; | Will you come? |
| Countdown, heading | Η παράσταση αρχίζει σε | The show starts in |
| Countdown, own `daysWord` `hoursWord` `minutesWord` `secondsWord` | ημέρες · ώρες · λεπτά · δεύτερα | days · hours · minutes · seconds |
| Schedule, heading | Το πρόγραμμα | The schedule |
| Schedule, `hint` | Τραβήξτε το τρενάκι για να δείτε τι έρχεται. Οι ώρες είναι ενδεικτικές. | Pull the train to see what comes next. Times are approximate. |
| Places, heading | Πού θα μας βρείτε | Where to find us |
| Game, heading | Σκάστε τα μπαλόνια! | Pop the balloons! |
| Game, `hint` | Έχετε 20 δευτερόλεπτα. Παίζουν μικροί και μεγάλοι. | You have 20 seconds. For all ages. |
| Game, `ask` | Πόσα θα προλάβετε; | How many can you pop? |
| Game, `start` · `again` | Παίζουμε! · Πάλι! | Let's play! · Again! |
| Game, `result` · `resultOne` | Σκάσατε {n} μπαλόνια! · Σκάσατε 1 μπαλόνι! | You popped {n} balloons! · You popped 1 balloon! |
| Game, `record` · `newRecord` | Ρεκόρ: {n} · Νέο ρεκόρ! | Best: {n} · New best! |
| Game, `scoreWord` · `scoreWordOne` | μπαλόνια · μπαλόνι | balloons · balloon |
| Photos, heading | Το άλμπουμ μου | My album |
| Wishes, heading | Μια ευχή στον ουρανό | A wish in the sky |
| Wishes, `hint` | Γράψτε μια ευχή και θα γίνει μπαλόνι. | Write a wish and it becomes a balloon. |
| Gift, heading | Για το δώρο μου | For my gift |
| Gift, `hint` | Πατήστε το κουτί για να ανοίξει. | Tap the box to open it. |
| Reply, heading | Σας κρατάμε θέση; | Shall we save you a seat? |
| Curtain | Κυρίες, κύριοι και παιδιά… | Ladies, gentlemen and children… |
| Curtain, the app's own • | Πατήστε για να ανοίξετε · Παράλειψη | Tap to open · Skip |
| Side scroll, the app's own • | Προηγούμενο · Επόμενο | Previous · Next |
| Game, for screen readers • | Δευτερόλεπτα που απομένουν: {n} | Seconds left: {n} |

His line under the album («Εδώ μπαίνουν οι φωτογραφίες του μικρού. Στο δείγμα ποζάρουν τα ζωάκια.») and his words inside the gift box explain the sample and aren't used.

**Names of tappable things** (screen readers only)

| Label | Greek | English |
|---|---|---|
| `tent` | Σκηνή τσίρκου | Circus tent |
| `clown` | Κλόουν, κάνει τούμπα | Clown, does a somersault |
| `carousel` | Καρουζέλ, γυρίζει πιο γρήγορα | Carousel, spins faster |
| `gift` | Άνοιγμα δώρου | Open the gift |
| `balloon` | Μπαλόνι | Balloon |

**Picture descriptions**

| Picture | Greek | English |
|---|---|---|
| aero | Αερόστατο | Hot-air balloon |
| arm, armL | Χέρι κλόουν | Clown's arm |
| b0 · b1 · b2 · b3 · b4 | Κόκκινο · Πορτοκαλί · Μπλε · Πράσινο · Μοβ μπαλόνι | Red · Orange · Blue · Green · Purple balloon |
| carou | Καρουζέλ | Carousel |
| chapel | Ξωκλήσι με μπλε τρούλο | Chapel with a blue dome |
| cloud1, cloud2 | Σύννεφο | Cloud |
| clown | Κλόουν | Clown |
| curtain | Κόκκινη κουρτίνα | Red curtain |
| ferris · stand | Ρόδα λούνα παρκ · Βάση της ρόδας | Ferris wheel · Ferris wheel stand |
| flag · flags | Σημαία · Σημαιάκια | Flag · Bunting |
| gift · lid | Κουτί δώρου · Καπάκι με φιόγκο | Gift box · Lid with a bow |
| l_day · l_night · l_rose | Λόφοι με σκηνές τσίρκου · Νυχτερινοί λόφοι με σκηνές · Ροζ λόφοι με σκηνές | Hills with circus tents · Hills with tents at night · Pink hills with tents |
| lights | Φωτάκια | String lights |
| loco · wheel | Τρενάκι · Ρόδα τρένου | Little train · Train wheel |
| wag0 · wag1 · wag2 · wag3 | Κίτρινο · Γαλάζιο · Πράσινο · Ροζ βαγόνι | Yellow · Blue · Green · Pink wagon |
| moon · sun | Φεγγάρι · Ήλιος | Moon · Sun |
| party | Σκηνή με στρωμένο τραπέζι | Tent with a laid table |
| rays · wrays | Ακτίνες ήλιου · Ακτίνες φωτός | Sun rays · Rays of light |
| tent | Σκηνή τσίρκου | Circus tent |
| every other `w_*` | Ζωγραφισμένο φόντο | Painted background |

**Words that exist in the app and stay as they are:** `INVITATION_LABELS` (Χάρτης, Αντιγραφή, the reply form, the calendar, Φωτογραφία {n} από {total}), and `FeedModuleBlocks.wishWriteYours`, `WishbookPage.messageAriaLabel`, `addToWishbook`, `wishSentTitle`.

**Sample details**, as the host would have typed them, in Greek on both languages' pages:

- Ευάγγελος, 9 May 2027, 20:00, Europe/Athens.
- Poem: Την κολυμπήθρα σκέφτομαι, / Θεέ μου, πώς θα χωρέσω; / Θα είμαι άραγε όμορφος; / Θα σκίσω, θα αρέσω;
- Family: today's four names. Labels as today.
- Schedule: 20:00 Το μυστήριο της βάπτισης · 21:00 Καλωσόρισμα και φωτογραφίες · 21:30 Φαγητό και παιχνίδια για παιδιά · 23:00 Τούρτα, μπαλόνια και χορός.
- Places: Ξωκλήσι Αγίου Γεωργίου (ceremony, the first item) · Κτήμα Μεγάλη Σκηνή (reception, the third item). Their map addresses are a search for the name.
- Wishes: Να γελάς πάντα δυνατά! (Γιαγιά Μαρία) · Να γίνεις ό,τι ονειρευτείς! (Θείος Κώστας) · Θα σου μάθω ποδήλατο! (Ξάδερφος Άρης) · Να κάνεις πολλές σκανταλιές! (Παππούς Νίκος).
- Gift: Σταύρος και Σέβη, Τράπεζα, GR00 0000 0000 0000 0000 0000 000. Zeros, so nobody can send money to it.
- Photos: his four posing animals, saved as pictures.

## File map

| File | Status | Job | Task |
|---|---|---|---|
| `lib/designs/contract.ts` | change | *Shapes* above | 1, 9 |
| `lib/designs/format.ts` | change | Drawing tags and attributes, new marks, the game, the opening | 1, 9, 10 |
| `lib/designs/compile/page.ts` | change | Places of three kinds, looks by kind, conditions | 1, 9 |
| `lib/designs/compile/svg.ts` | new | Which drawing tags and attributes pass | 1 |
| `lib/designs/compile/{selectors,styles}.ts` | change | Styles for the app's parts | 1 |
| `lib/designs/styles.ts` | change | A part's rule is stronger than the app's own | 1 |
| `lib/designs/values/{types,words,people}.ts` | new, `values.ts` goes | Shapes, own texts, the family | 2 |
| `lib/designs/values/{cover,places,schedule,photos,wishes}.ts` | new | An event's data as values | 3, 4, 5, 6, 7 |
| `components/designs/{DesignNode,DesignSection}.tsx`, `design.css` | change | Photos, parts, conditions, drawings, letters | 2, 3 |
| `components/designs/parts/*` | new | What the app draws itself | 3 to 9 |
| `lib/designs/runtime/{fit,scroll,box,dust}.ts` | new | One interaction each | 3, 5, 6, 10 |
| `hooks/useDesignGame.ts`, `lib/designs/bestScore.ts` | new | The balloon game | 9 |
| `components/designs/CurtainOpening.tsx` | new | The curtain | 10 |
| `components/saveMyDate/invitation/sections/info/{RsvpForm,RsvpSessionRows}.tsx` | change | `data-part` names, nothing else | 8 |
| `components/designs/proof/*` | change | The sample event and its sections | 2 to 10 |
| `docs/superpowers/plans/2026-12-27-invitation-designs-proof/circus/*.cjs` | new | One file per section of the page's maker | 3 to 10 |
| `public/design-proof/*` | change | The designer's files | 3 to 10 |

---

## Found while building

**For the tasks still to come** (tasks 1 to 4, 27 December 2026):

- Every `data-app` element gets `dz_part` from `DesignNode`. A part itself needs only `data-part`, and `dz_button` when it is a button.
- A part's function gives null when there is nothing to show. A component that draws nothing by itself leaves its empty element behind.
- Values come from the version being drawn (`useDrawnVersion`), never from the newest pack, or an open text changes under the host's hands.
- `vw` on a part is written as `calc(N*var(--dz-vw))`: a part inside `.smd-invitation` would measure `cqw` on that frame.
- A section that changes by itself is a component in `SHEETS` of `ProofSections.tsx`, so only it draws again. The others fill `FILLINGS`.
- `circus/shared.cjs` has `cloud`, `words`, `PAINTED`, his red button (`pill`) and the hot-air balloon. `figure` comes from `figures.cjs`, his easings and jumps from `moves.cjs`.
- After running the maker, wait about 8 seconds before opening the dev page. Opened while the server compiles, it stays empty.
- Playwright's WebKit on Windows draws this font without its bold, on his page too.
- `check-page.cjs` checks the page as a whole. Each task that adds a section adds it to `SECTIONS` and `HEADINGS` there, with a check of what a tap does.

**From tasks 5 to 7** (28 December 2026):

- Each section's own checks are a file: `check-train.cjs`, `check-album.cjs`, `check-wishes.cjs`, called by `check-page.cjs`. A new section with much to try gets its own.
- A class name in a section's styles must not be one the figures use (`.body` clashed). A figure now stands in more than one section, so a check looks for it inside its own.
- A button that is off keeps `aria-disabled`, never `disabled`: that takes the keyboard's focus away, and Safari then starts at the top of the page.
- Whatever goes to a calendar says the exact moment (UTC), never only the hour.
- Photos are cut to ten before their descriptions are written, or they count too many. Part 3b does the same with a real event's photos.
- Wishes keep their look when one comes in front: looks count from the first wish that was there (`turn`). Part 3b must count wishes from other guests that arrive while the page is open the same way, or not show them live.
- A wish's message can be null in the API. Part 3b decides what such a balloon shows.
- Safari: a row that scrolls covers what comes after it unless that has `position: relative`. A box with `aspect-ratio` needs `min-height: 0`. `:has(:nth-child(5))` isn't looked at again when a fifth item comes.
- A field shows its focus ring at every tap, so a design may draw its own (`:focus-visible` with a `box-shadow`).
- The app fades hovered buttons to 0.85 (`globals.css`). `.dz` and `.dz_button` are left out of that.
- A picture of a section taller than the screen makes Chromium turn hover on: the album's arrows appear and push what follows down by 47 px. It isn't on the page.

**From tasks 8 to 10** (28 December 2026):

- Every new page or check on the trial page meets the curtain first: `openCurtain` from `check-curtain.cjs`, or `?edit=1`. Pages that open at the same time on a busy computer can lose the curtain, because its two seconds run out.
- The form's box (`data-part="form"`) is drawn by `RsvpPart` around the reply-by date, the form with its errors, and the thanks. It stays after sending.
- A page-wide `:has()` rule in `design.css` restyles the whole page at every change and broke four checks. The game's rules hang on `[data-dz-section='game']`.
- The app cuts every transition to 1 ms when the visitor wants less movement. A fade that must stay needs `!important`.
- The specks (`data-burst="dust"`) are one more child of their section. The compiler rewrites `:last-child` and its kind so the designer's own elements count.
- Tests that type letter by letter through the whole circus take 1.5 to 2 s each and get 30 s: jsdom reads the design's styles again for every letter.
- The real page passes the event's own id to `GameSection` (the best score is kept per event) and says when replies are closed: `RsvpPart` can't say that yet. Part 3b.
- Chromium, emulated: a tap that comes right after the train was flicked can be swallowed, because it ends the glide. Try it on a phone.
- The two files `lib/focusOnce.ts` and `lib/openings/loadPicture.ts` are the same files as on `claude/kan-350-openings`.

**For the guide, all at once in Task 11** (the online one first, then the copy and the spec):

- Rule 5 (a movement after a tap ends within 1.5 s, an arrival within 1 s) is stricter than his own page: the train arrives in 1.9 s, a wish rises for 1.7 s, the carousel goes 2.6 s after a tap. The rule becomes 3 s after a tap and 2 s for an arrival, and the carousel goes back to his 4 times for 2.6 s.
- `data-appear` stands on the `data-scroll` element, never on the items that stop in it: scrolling follows items that move, and nothing is seen to arrive. The element says `overflow-x: auto`, never `overflow: auto`.
- What the parts draw: `scroll-buttons` two `button`; `calendar` one `label` and four `button`; `wish-form` `form`, `label`, `field`, `button`, `message`; the gift's details and the reply form as built. A button that is off is faded to 0.4 and answers neither `:hover` nor `:active`.
- One of several buttons in a part sinks with a see-through 4 px border on top, `background-clip: padding-box` and 4 px less padding below, because a part can't be moved.
- A `data-box` opens every `data-box-inside` of its item, or of its section when it is in no item: two boxes in one section open together, so each stands in its own item. It throws stars only when it opens. Before the page's scripts run its inside is open.
- A wish that was just sent has `data-new` until its movement ends, then throws its stars, and doesn't also appear. It gets the last look. It needs room inside its row, reaching behind the form, because a row cuts what leaves it.

- `data-app` never stands on or inside a `<p>`, a heading or a `button`. A place or a list stands inside the section, never on the `<section>` itself.
- A `data-box` can't stand in the inside that only it opens.
- `svg`: `xmlns`, `version`, `xml:space` and `clip-rule` are left out without a word, `stroke-miterlimit` passes, `aria-hidden` doesn't (`data-decor` does that). One path holds at most 4,000 signs.
- Letters move only with `display: inline-block` on `[data-letter]`. `:nth-child` starts again at each word, `--i` counts through the whole text. `data-fit` makes a `<span>` a block.
- An app part can't move. To make a button sink when pressed, move the element around it.
- Stars take three colours and start at 0.45 of the height.
- Many fonts have no figures of equal width. A countdown that must not jump needs `data-letters` and a smallest width per figure.
- The guide promises a photo "with the crop the host chose". `DesignPhoto` holds only an address and words: part 3b adds the crop.

- The reply: the examples that colour the chosen answer need a `color` beside the `background`. A design that says nothing gets a 4 px border, a light tint and dark words. A design that dresses `choice` also dresses `choice` with `data-selected`. `:focus-visible` on `choice` never matches; the app draws that ring. The reply-by date, the errors and the thanks all stand inside `form`, and share the name `message`.
- `data-on-seen` plays the first time, and in the reply once more after a guest's yes.
- The game: the play area is always there, so no `data-if` or `data-unless` on it or around it. The sample `.sky` says `overflow: clip`, because the keyboard moves a box that is `hidden`. `data-burst` on the play area is for the end of the game, on a look for each pop. `--y` counts only with movement off, `--time` comes in ms, and `data-appear` doesn't stand on a look.
- The curtain writes a dark shade of `primary` on `secondary`; the app changes the shade when it can't be read.
- An arrival stays in the `animation` list of every later rule for the same element (such as `[data-play]`), or it plays again after each tap. Stars on something with `data-appear` fly when its movement ends, 34 of them.
- The specks are gold in every design. The spec says they take `--burst-1` to `--burst-3`: it changes.

---

## How every task that draws a section works

1. Read his section in `src.html`: its styles, its markup, and every line of the script that touches it.
2. Write `circus/<section>.cjs`: `module.exports = { css, html, texts, labels, pictures }`, using the helpers of `circus/shared.cjs`. Everything stays inside `docs/designs/guide.md`: no script, `data-` marks for places and movement, a resting look that is complete without movement.
3. Copy the pictures it needs from `scratchpad/designer-artifact/img/` to `public/design-proof/img/`, byte for byte.
4. Run the maker: `node docs/superpowers/plans/2026-12-27-invitation-designs-proof/make-circus.cjs public/design-proof`. The page must compile with no problem (`circusFiles()` in a test).
5. Compare with his at 390 and 1280 px, in Chromium and WebKit: `node <scratch>/compare.cjs <wt> <section> <width> [webkit]` writes the two side by side into `scratch/compare/`. Open the picture and look. Sizes, places, colours, weights, line breaks and overlaps agree, apart from what this plan names as different.
6. Look at movement too: a series of pictures during it, his and ours.
7. Look at it still (reduced motion), in English, at 360 px, and with a name twice as long.

A guide rule that makes his look impossible is reported, not bent.

---

### Task 1: The compiler knows every section

**Files:** change `lib/designs/contract.ts`, `format.ts`, `compile/page.ts`, `compile/selectors.ts`, `compile/styles.ts`, `compile/problems.ts`, `styles.ts` and their tests. New `compile/svg.ts` and its test. Not `game`'s own checks (Task 9).

**Interfaces:** *Shapes* above. `DESIGN_MARKS` gains `photo`, `app`, `if`, `unless`, `scroll`, `letters`, `fit`, `box`, `box-inside`. `APP_MARKS` gains `data-open`, `data-now`, `data-new`, `data-letter`, `data-part`, `data-selected`. New problem codes: `drawing` (a drawing tag, attribute or value that can't pass), `partStyle` (a style the app's parts don't take). `DesignNode` in the pack gains `draw?: Partial<Record<DrawingAttribute, string>>`, keyed by React's names (`strokeWidth`).

**Rules**

- A place stands where its rule says: a list's places inside `data-item`, the rest outside. An unknown one is `placeUnknown`, a missing Must one `placeMissing`, a filled one `placeNotEmpty`. That covers `data-text`, `data-photo` (only the word `photo`) and `data-app`.
- `extras` is allowed outside the list in every section, `scroll-buttons` in a section that holds a `data-scroll`. A place without a value on the trial page is still a valid place.
- `data-if` and `data-unless` name a text, `photo` or the list that belongs where they stand, a text of the design's own, or a flag. Anything else is `placeUnknown`.
- `data-item="ceremony"` only where the list has `looks`, only its kinds, each once, and always one plain look beside them (`list` when it is missing).
- `data-letters` and `data-fit` only with `data-text`. `data-box` only on a `button` (`tapButton`), and a section with one needs a `data-box-inside` in the same item or section, and the other way round (`mark`).
- `svg` needs `data-decor` or `data-label` (`label`). Drawing tags only inside an `svg`, and only drawing tags in there. Attributes: `viewBox d points x y x1 y1 x2 y2 cx cy r rx ry width height transform fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset stroke-opacity fill-opacity fill-rule opacity preserveAspectRatio`. A value is letters, digits and `. , ( ) # % + -` and spaces, at most 4,000 of them, and never `url(`.
- A selector that ends in `[data-part="…"]` reaches only the app's parts inside the design: `:where(.dz_part *)` in the place of `:where(.dz)`. The name must be one of `PART_NAMES`. After it only `[data-selected]`, `:hover`, `:active`, `:focus-visible`, `:disabled`. A list of selectors that mixes parts and the design's own elements becomes two rules.
- On such a rule only: `color`, `background…`, `border…`, `box-shadow`, `font…`, `letter-spacing`, `line-height`, `text-transform`, `text-shadow`, `text-decoration…`, `padding…`. Anything else is `partStyle`.
- `designCss` writes a part's rule with the frame's class three times, `.dz_frame-<id>.dz_frame-<id>.dz_frame-<id>`, so it beats `.smd-invitation .rsvp-form input`.

**Tests (write them first):** one per rule, right and wrong. The circus as it is still gives the same pack, apart from what `:where` names. The guide's own small design, read out of `docs/designs/guide.md`, compiles once `plain` is taken out of it. `[data-part="field"]` wins over `.smd-invitation .rsvp-form input` in a real stylesheet, and `.btn, [data-part="button"]` doesn't make `.btn` stronger. A drawing value with `url(` or `javascript:` is refused.

**Done when** the tests under `lib/designs` pass, types and lint are clean, and the trial page draws exactly as before.

---

### Task 2: The page draws every kind of place

**Files:** `lib/designs/values.ts` becomes `values/{types,words,people}.ts` with its test. New `components/designs/parts/{parts.ts,PartFrame.tsx}`. Change `DesignNode.tsx`, `DesignSection.tsx`, `design.css`, `proof/DesignProof.tsx` and its stories, the tests.

**Rules**

- `DesignSection` takes *Shapes*' props. The proof makes the family's values with `peopleValues(section, words, lang, editing)` (today's `designValues`) and hands over the saved section, so typing works as today.
- `data-photo`: the element with `<img class="dz_photo">` inside, filling it (`object-fit: cover`), lazy, with the photo's own alt text. No photo, no element.
- `data-app`: the element with what `parts[name]?.(item)` gives. Null or no part, no element.
- `data-if`, `data-unless`: a text counts when it isn't blank, or when the host can type in it while editing. A photo, a list with items, a flag.
- A list item takes the look of its `kind`. Without a look for it, the plain looks take turns among the items that have none of their own. The key keeps holding the look.
- `data-now` and `data-new` stand on the item's element.
- A drawing: `svg` with `draw` spread on it, `role="img"` with its label, or `aria-hidden` and `focusable="false"`.
- `PartFrame` is a `div` with `smd-invitation dz_part`, for parts that need the invitation's own styles (the reply form, the bank details). It clears that class's white background, size and alignment, and sets `--site-text`, `--site-muted`, `--primary`, `--btn-bg`, `--btn-text` from the pack's colours, which `DesignRoot` puts on the root. Small parts (a button, a link) don't use it: its `container-type` would give them no width. They get `dz_part` with their own base look from `design.css`: `.dz_button` is at least 48 px high with the pack's button colours, and a focus ring that shows on any background.

**Tests:** each line above. A list of three places with looks for two of them. A photo and its `data-unless`. A blank text with `data-if` for a guest and for a host. A part that gives null. The family's tests pass unchanged apart from the new props.

**Done when** `check.cjs` still passes 28 of 28 on a build, and the trial page looks the same as before in four pictures (390 and 1280 px, Chromium and WebKit).

---

### Task 3: The cover and the poem

**Files:** new `lib/designs/values/cover.ts`, `lib/designs/runtime/fit.ts`, `components/designs/parts/RsvpLinkPart.tsx`, `components/designs/proof/{proofEvent.ts,ProofSections.tsx}`. The maker splits: `circus/{shared,family,cover,poem}.cjs`, `make-circus.cjs` puts them together in his page's order. Change `DesignNode.tsx` (letters), `useDesignRuntime.ts` (fit), `DesignProof.tsx`, `DesignProofPage.tsx` (its sky above and below goes), `DesignProof.stories.tsx`.

**Interfaces**

```ts
// lib/designs/values/cover.ts
export function coverValues(event: { title: string; startAt: string | null; timeZone: string; place: string | null }, words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues;
// date «Κυριακή 9 Μαΐου 2027», time «8:00 μ.μ.», both in the event's time zone. Nothing without a date.
// lib/designs/runtime/fit.ts
export function fitTexts(root: HTMLElement): () => void; // returns its stop
// components/designs/parts/RsvpLinkPart.tsx
export function RsvpLinkPart({ label }: { label: string }): ReactNode; // a real link to the reply section in the same design, smooth unless movement is off
// components/designs/proof/proofEvent.ts
export const PROOF_EVENT: ProofEvent; // every sample detail above, typed with the app's own types where they exist
// components/designs/proof/DesignProof.tsx gains
sections?: readonly DesignSectionName[]; // draw only these, for the stories
```

**Rules**

- `data-letters`: the whole text once for screen readers (`.dz_sr`), then hidden from them one `span.dz_word` per word (`inline-block`, never broken) holding one `[data-letter]` per letter with `--i` counted across the whole text. Letters are what a reader sees as one (`Intl.Segmenter`, `Array.from` without it). The host types in the whole text, without letters.
- `data-fit`: while the longest word is wider than the element, the text gets smaller, down to half its size. It starts from the size the design or the host chose, is measured again when the fonts arrive, the width changes or the text does, and never leaves a trace when it isn't needed. It works with letters and while typing.
- The cover: everything of his `#top` apart from the curtain and what comes in with it (Task 10). The sun with its turning rays, two drifting clouds, the hills, the hot-air balloon, the stage with tent, clown and elephant that move by themselves and on tap (tent: jumps, its flag flies up, stars, the name's letters wave through `:has()`), the bunting along the top, the paper card with name, line, date and button. The name in letters coloured red, orange, blue, green, red, orange, blue in turn (`:nth-child(5n + …)` over words), at the size his letter pictures had.
- The poem: the cloud, his four lines as one text with line breaks, the clown hanging from three balloons with their strings as a drawing.
- One `h1`.

**Tests:** cover values in both languages, a midnight start in another time zone, no date. Letters: Greek with accents, two names, an emoji, the text read once. Fit: a long word, a short one, a host's own size, a change of width (jsdom has no sizes: give the elements some). The link leads to the reply. `circusFiles()` compiles with no problem and every picture has its words.

**Done when** both sections agree with his at both widths in both browsers.

---

### Task 4: The countdown and the map cards

**Files:** new `lib/designs/values/{countdown,places}.ts`, `components/designs/parts/MapPart.tsx`, `circus/{countdown,places}.cjs`, `components/designs/proof/CountdownSheet.tsx`. Change `proofEvent.ts`, `ProofSections.tsx`, the stories.

**Interfaces**

```ts
export function countdownValues(parts: CountdownParts, labels: InvitationLabels, words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues;
export function placesValues(places: readonly EventPlace[], words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues; // kind from art, sessions joined with " · "
export function MapPart({ href, label, place }: { href: string; label: string; place: string }): ReactNode; // opens in a new tab, read as "Χάρτης, Ξωκλήσι Αγίου Γεωργίου"
```

**Rules**

- The countdown ticks every second through `useInvitationCountdown` and draws again only its own section. It starts at zero like today's, so the server and the page agree.
- The numbers don't jump sideways as they change (`font-variant-numeric: tabular-nums`).
- His four balloons, rays, Ferris wheel and rose hills. His two cards with the swaying chapel and party tent, the day hills, the balloon at the bottom right. The plain look for any other place uses the party tent.
- His cards say the hour. Our list has no place for it (the train says it), so it isn't there.

**Tests:** values in both languages, a place without address or map, three places. A tick changes only the countdown. The map link's name.

**Done when** both agree with his. Then every check of *Checks* below, a push, and the first look for the owner: the cover, the poem, the countdown, the family and the map cards.

---

### Task 5: The train

**Files:** new `lib/designs/values/schedule.ts`, `lib/designs/runtime/scroll.ts`, `components/designs/parts/{ScrollButtons,CalendarPart}.tsx`, `circus/schedule.cjs`. Change `DesignNode.tsx`, `useDesignRuntime.ts`, `design.css`, the proof.

**Interfaces**

```ts
export function scheduleValues(days: readonly FeedScheduleDay[], words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues; // now from the row's state, day only with several days and only on its first item
export function scrollByOne(scroller: HTMLElement, by: 1 | -1, still: boolean): void; // to the next thing that stops, or by most of its width
export function ScrollButtons({ previous, next }: { previous: string; next: string }): ReactNode; // finds the data-scroll of its own section, each off at its end, both gone when nothing scrolls
```

**Rules**

- A `data-scroll` element can be focused, is named by the section's heading, and the arrow keys, Home and End move it. Its own scroll bar is hidden, and the page still scrolls when the finger starts on it and goes up or down.
- `data-scroll` stands around the locomotive and the list, so the locomotive leads.
- The whole train rolls in from the right once (`data-appear` on the train, his 1.9 s), on wheels that turn, with smoke. The four animals ride and do their tricks on tap. Rails, sleepers, day hills. After the last look the wagons start again with yellow.
- The calendar's four links under the train, dressed as he dresses buttons. His page has none: the guide asks for them.

**Tests:** values (two days, an item under way, no place). Buttons: ends, one item, keyboard, movement off. Twelve items.

**Done when** it agrees with his, and in WebKit with touch the train follows the finger while the page still scrolls.

---

### Task 6: The album and the gift box

**Files:** new `lib/designs/values/photos.ts`, `lib/designs/runtime/box.ts`, `components/designs/parts/GiftDetailsPart.tsx`, `circus/{photos,gift}.cjs`, `public/design-proof/photos/*.webp`. Change `useDesignRuntime.ts`, `watch.ts` if needed, `design.css`, the proof.

**Interfaces**

```ts
export function photosValues(photos: readonly { id: string; url: string; alt: string }[], words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues; // 10 at most
export function toggleBox(button: HTMLElement, still: boolean): void;
export function GiftDetailsPart({ holder, bank, iban, labels }: { holder: string; bank: string; iban: string; labels: InvitationLabels }): ReactNode; // data-part message for the lines, button for copy
```

**Rules**

- A `data-box` opens the `data-box-inside` of its own item, else of its section. `data-open` on both, `aria-expanded` on the button, `aria-controls` to the inside. A second tap closes it. The inside takes no space while closed, but only once the page's scripts run (`[data-live]`): without them it is open. While the host edits everything is open. Movement off: it opens at once.
- The mark survives a redraw of the section (the list changes, the language changes).
- `data-burst="stars"` on the box throws them when it opens, not when it closes.
- The album: the bunting, four photos pegged on a line and swaying, sideways, the carousel with three riding horses in front of and behind the post. On tap it goes round faster with stars, as near as his as styles allow. The sample photos are his four posing animals on their colours, made once from his page, 600 px, without his captions.
- The gift: his box shakes until it is opened, the lid flies off, stars, and the panel with the bank details pops up under it.

**Tests:** box: own item before section, two boxes, close, redraw, editing, still, keyboard. Photos: eleven become ten. Copy says «Αντιγράφηκε ✓».

**Done when** both agree with his.

---

### Task 7: The wishes

**Files:** new `lib/designs/values/wishes.ts`, `components/designs/parts/WishForm.tsx`, `hooks/useWishForm.ts`, `circus/wishes.cjs`, `components/designs/proof/WishesSheet.tsx`. Change `design.css`, the proof.

**Interfaces**

```ts
export function wishesValues(wishes: readonly { id: string; guestName: string | null; message: string }[], sent: readonly string[], words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues; // 5 at most, newest first. `sent` are the wishes sent since the page opened
type WishFormProps = { words: { field: string; placeholder: string; send: string; sent: string }; maxLength: number; onSend: (message: string) => Promise<void> };
```

**Rules**

- The trial's form keeps the wish on the page and sends it nowhere. It is at most as long as the wishbook's own (`maxMessageLength` of today's composer).
- While it is being sent the button is off. A failure leaves the text in the field and says so with the app's own words for it. After sending, the field is empty and the note is read out.
- A sent wish comes first with `data-new` until its movement ends, then the mark goes. His: the balloon rises from the form to the front of the row in 1.7 s, then stars. With movement off it is simply there.
- Four balloons in his order and colours, a long wish cut at a set number of lines, sideways.

**Tests:** five at most with a sixth sent, a wish without a name, 300 letters, an empty one isn't sent, a failure keeps the text, the mark goes away, also with movement off.

**Done when** it agrees with his, and sending one looks like his.

---

### Task 8: The reply at night

**Files:** new `components/designs/parts/RsvpPart.tsx`, `circus/rsvp.cjs`. Change `RsvpForm.tsx` and `RsvpSessionRows.tsx` (names only), `design.css`, the proof.

**Rules**

- `data-part` on today's form: `form` on the form, `label`, `field` on inputs, selects and the text area, `choice` with `data-selected` on each answer, `button` on send, `message` on the status, the note and the thanks. Not one style, class or element changes, and today's invitations draw exactly the same.
- `RsvpPart({ labels, send, sessions, deadline })` is today's `RsvpForm` in a `PartFrame`. Without `send` it thanks and saves nothing: that is the trial.
- The night: string lights, moon, twinkling stars, the lion as king, night hills, the yellow heading, the paper with its red top edge, fields and answers dressed as his. The chosen answer is red with white words. The form can grow: with three sessions the hills stay at the bottom.
- Contrast 4.5 to 1 for every text of the form, on its own background.

**Tests:** the names on the form. The form in a design: send, thanks. Existing tests of the form pass unchanged.

**Done when** it agrees with his, apart from the app's own words and fields.

---

### Task 9: The balloon game

**Files:** new `hooks/useDesignGame.ts`, `lib/designs/bestScore.ts`, `components/designs/parts/GameStart.tsx`, `components/designs/GameSection.tsx`, `circus/game.cjs`. Change `contract.ts`, `format.ts`, `compile/page.ts`, `DesignNode.tsx`, `stars.ts`, `design.css`, the proof.

**Interfaces**

```ts
// Marks: data-game="tap" (once, only in "game"), data-seconds="20" (5 to 60, 20 without it)
type Flying = { key: number; look: number; x: number; time: number }; // time in milliseconds
type DesignGame = { state: 'ready' | 'playing' | 'over'; score: number; seconds: number; best: number; flying: readonly Flying[]; start: () => void; pop: (key: number) => void; leave: (key: number) => void };
export function useDesignGame(options: { seconds: number; looks: number; still: boolean; eventId: string }): DesignGame;
export function readBest(eventId: string): number; // 0 without storage
export function saveBest(eventId: string, score: number): void;
```

**Rules**

- The looks are `button[data-item]` straight inside `data-game`. They need a name. The section needs its five words, and `{n}` in `result` and `record` (`headingWords`' sibling, code `gameWords`).
- A new balloon every 330 to 560 ms, faster as the time runs down (his `duration - elapsed × 45`), at most 12 at once. `--x`, `--y`, `--time` on each. It leaves when it is tapped or its movement ends.
- It counts when the finger goes down, not when it lifts, and once. Enter and Space work. With movement off a balloon stands still in its place for two seconds.
- `score` and `seconds` are numbers. `playing` is a flag. The start button isn't drawn during a game, then says `again`. `result` says `resultOne` for one, else `result`, then the record in the same line. The result is read out, the seconds aren't, apart from their name.
- The game stops when its section leaves the screen or the page is hidden, and starts again only from the button.
- The best score stays on the phone, per event.
- His sky, balloons, score, clock, message and button. 9 stars for a balloon, 30 at the end.

**Tests** with false timers: a whole game, one balloon, none, a record, storage off, twelve at most, twice on one balloon, leaving the page, movement off, keyboard.

**Done when** it agrees with his and a game of 20 seconds with 40 taps runs in both browsers without a missed tap.

---

### Task 10: The curtain, the arrival and the gold dust

**Files:** new `components/designs/CurtainOpening.tsx`, `hooks/useCurtain.ts`, `lib/designs/runtime/dust.ts` or a drawn layer in `DesignNode`, `circus/opening.cjs`. Change `format.ts` and `compileDesign.ts` (`opening`), `DesignRoot.tsx`, `watch.ts`, `useDesignRuntime.ts`, `design.css`, `circus/cover.cjs`, the proof.

**Interfaces**

```ts
// In the pack, from design.json. Its pictures get numbers like any other.
opening?: { id: 'curtain'; pictures: { curtain: PictureId; trim?: PictureId }; text?: DesignWords };
// The names follow the shared openings of claude/kan-350-openings, so it can move there: size, tap and onEnd mean the same.
type CurtainOpeningProps = { curtain: string; trim?: string; text?: string; hint: string; skip: string; still: boolean; onOpen: () => void; onEnd: () => void };
// DesignRoot
waiting?: boolean; // nothing appears yet: the guest hasn't opened the curtain
```

**Rules**

- Two halves over the whole screen, the right one mirrored, the trim along the top, the yellow plate with his line, the hint, Skip at the top right. A tap anywhere, Enter or Space opens it. Escape and Skip end it at once.
- `onOpen` at the tap: the cover starts to arrive behind the moving curtain. His 1.7 s and his curve. Then `onEnd` takes it away and the focus goes to the page.
- The page behind it can't be scrolled, tabbed into or read out while it is closed.
- Pictures that take over 2 seconds, or fail: no curtain. Movement off: a short fade, no slide.
- On the trial page it plays on every visit, and not with `?edit=1`.
- The arrival, all in the design's styles with `data-appear`: the tent rises after 0.5 s, the clown flies in at 1.2 s, the elephant rolls in at 1.5 s, the letters fall one by one from 1.7 s, 34 stars (as near as `data-burst` gives).
- `data-burst="dust"` on a section: 20 gold specks rise over it, never in the way of a finger, only while it is on screen, none with movement off. The same specks on the server and in the browser.
- Without scripts, or when something fails, the page is there and complete.

**Tests:** tap, keyboard, Skip, Escape, slow pictures, movement off, the focus, nothing appears before the tap, dust not drawn still. The pack takes an opening and refuses another id or a missing picture.

**Done when** the opening agrees with his in a series of ten pictures.

---

### Task 11: Side by side, and the checks

**Files:** `check.cjs` for the whole page, `docs/designs/guide.md` and the spec where building showed a rule was wrong or missing (the online guide first), the overview's table *What the trial build found*, the two plans.

- [x] The carousel goes 4 times as fast for 2.6 s after a tap, as his does.
- [x] The lion performs once more after a yes: 0.5 s after a reply that says yes was sent, the reply section's `data-on-seen` elements play again, with their stars. Not after a no, not with movement off, not for a host.
- [x] Compare every section with his once more, all at once, at 360, 390, 768 and 1280 px, in both browsers. A list of what still differs, each either fixed or named with its reason.
- [x] One pass as a guest with a screen reader's eyes: the order of headings, every button's name, nothing said twice, the tab order.
- [x] One pass on weight and smoothness: how many bytes the page loads before and after scrolling, how long a slow phone (6× slower) needs for a frame while scrolling each section.
- [x] A review of the whole difference since `14b2cd4c` by fresh eyes, then what it finds settled.
- [ ] *Checks*, a push, the new address, the 20-odd checks on the live address, and a message to the owner that says at the top what is on the page and what isn't.

**What it taught**

- A result says «Νέο ρεκόρ!» in place of the record when the guest has just beaten it, as his page does. One balloon has a word of its own beside the number.
- The game's clock has to look whether a game is still on before each frame. One frame after the stop left balloons hanging in the sky.
- The page takes the focus in the same moment the curtain leaves it (`useLayoutEffect`). A step later, a Tab pressed in between goes astray in Safari.
- A copy button selects the account number when the browser refuses the clipboard, and the reply doesn't take the focus by itself.
- After a change to the designer's files: run the maker, then `npx vitest run components/designs/proof/keptDesign.test.ts -u`, and give the server's tests the new pack.

**Still different from his, each on purpose or his to decide**

- It starts a little slower than his page, because the app checks and draws it. The game drops more frames on a phone six times slower than this computer.
- The lion's stars fly as it starts. His come 1.1 s later.
- The carousel's horses hop in step.
- The labels over the parents' names are the app's own, «Ο μπαμπάς» and «Η μαμά». The godparents have none.
- Light words on light backgrounds: «Σας κρατάμε θέση;» has a contrast of about 2.6, the green letters 3.0, the orange ones 2.3, white on balloons 1.9 to 3.9.
- The floating «Θα έρθετε;» button is left out.

## Checks

```bash
npx tsc --noEmit
npx eslint .
npx prettier --check $(git diff --name-only 14b2cd4c -- '*.ts' '*.tsx' '*.css' '*.cjs')
npx vitest run
npx next build
node <scratch>/serve.cjs <wt> <scratch>   # the browser checks, and 404 as production
```

All clean before every push. The proof's page stays `noindex`, out of the sitemap, and the only one that loads the design code.
