# Invitation designs uploaded in admin: how the parts fit

> **For agentic workers:** This file is the map, not a task list. Build from a part's own plan, with superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Only part 2 has one so far: `2026-12-27-invitation-designs-proof.md`. Write each other part's plan with superpowers:writing-plans just before that part starts, from its section here and the spec.

**Goal:** The co-founder uploads an invitation design as a zip in admin, and hosts use it like today's Save my date themes, with no release per design. The circus is the first one.

**Architecture:** The zip is compiled in the browser into a *pack* (strict JSON, no code, no addresses). The server stores versions of it on a theme row. React draws the pack inside the feed's existing drawing seam, `FeedTopParts`, and the app's own code runs the interactions.

**Tech stack:** storywall: Next.js App Router, React 19, TypeScript, zod 4, css-tree 3.2.1, fflate, esbuild (already here), vitest, Storybook. guestwall-be: Spring Boot, PostgreSQL with Flyway, JSON Schema.

**Spec:** `docs/superpowers/specs/2026-12-26-invitation-design-packs-design.md`. **The designer's rules:** `docs/designs/guide.md`, a copy of https://claude.ai/artifact/RDQpxMNJQFivtUUMCLb1LP. If a part changes a rule of the file, change the document first, then the copy and the spec.

## Why only the proof has a full plan

The owner's order: the proof goes on real phones first, and the rest waits for their yes. If the phones say no, the drawing changes, and with it the code of every later part. What can't wait is here: each part's files, the shapes the parts share, the order, and what the trial build found.

## What is built, 28 December 2026

The first working version covers the circus only: upload, publish, pick, edit, save, guest view. Its plan is `2026-12-28-invitation-designs-first-version.md`, with everything that was tried and the results. It cuts across the parts below, so none of parts 3a to 9 is finished except where the table says so. Nothing is pushed or merged: storywall `claude/kan-366-design-first-version`, guestwall-be `claude/kan-365-invitation-designs`.

| Part | Built | Left |
|---|---|---|
| 1 | | The other session's openings, not on `staging` yet (KAN-347 to KAN-351) |
| 2 | All of it, with the yes from the phones | Take the trial page and the `vercel.json` line away before a pull request |
| 3a | The shapes of the pack, `texts`, the `game` section, the exported schemas and the row of a design | The marks of the other 12 sections (KAN-368) |
| 3b | The zip, the 12 sections of the circus with an event's own data as member, signed out and in English, empty sections, a section or a design that fails | The other 12 sections (KAN-368). The checker and the starter page (KAN-369) |
| 4 | Versions, publishing and going back, pictures by their hash, the pack in the layout and public answers, the masks' route, the server's own checks, the kinds and event types in the lists | A `variable` mark for uploaded fonts. The circus uses a font inside the app, so nothing needed it |
| 5 | The game, the box, the wishes, the scenes and the curtain, in the design's own code | The curtain as a choice among the openings (KAN-370, after part 1) |
| 6 | The upload drawer, the versions' table, the preview at two widths, the publish question | The measured half of the report and its lines in words (KAN-369), full screen on a phone, deleting a design, the kit's download |
| 7 | Picking in the Theme sheet, the way back, typing, hiding, moving, photos, the game in the Add list, colours and fonts from a design | Picking a design in the event wizard |
| 8 | | All of it (KAN-369) |
| 9 | The circus is a zip that compiles with no problems | A picture for its card, its font cut to Latin and Greek, a second design (KAN-371) |

**Measured** on the signed-out page of a finished build, circus against a painted theme: the pack adds 21 KB compressed to the page's HTML (the limit is 60). A design's own code is 48 KB of scripts and 7 KB of styles, compressed, loaded only where there is a design. Pictures 510 KB against 263 KB. Fonts 573 KB against 177 KB: Playpen Sans as Google cuts it, 544 KB in three files. Cutting it ourselves is in part 9.

## Order

| Part | What | Repository | Branch, from the latest `staging` | Needs |
|---|---|---|---|---|
| 1 | Openings merged | both | `claude/kan-351-opening-choices`, `claude/kan-348-invitation-opening` (another session's) | nothing |
| 2 | Proof | storywall | `claude/invitation-design-packs` | nothing |
| 3a | The stored shapes | storywall | `claude/invitation-designs-format` | 2, with the owner's yes |
| 3b | Drawing every section, and the designer's checker | storywall | `claude/invitation-designs-drawing` | 3a |
| 4 | Server | guestwall-be, and a small storywall PR | `claude/invitation-designs-server` in both | 3a |
| 5 | Interactions and the curtain | storywall | `claude/invitation-designs-interactions` | 1, 3b |
| 6 | Admin | storywall | `claude/invitation-designs-admin` | 3b, 4 |
| 7 | Hosts | storywall | `claude/invitation-designs-hosts` | 3b, 4. 5 for the game |
| 8 | Designer's kit, finished | storywall | `claude/invitation-designs-kit` | 5, 6 |
| 9 | The circus, then a second design | no code | | 5, 6, 7 |

- 3b and 4 can run side by side. So can 5, 6 and 7, apart from the files named under [Shared files](#shared-files).
- 3a is split from 3b because the server checks packs and layouts against schemas that the app exports.
- The openings branch touches none of the proof's files, so 2 doesn't wait for 1.
- Nothing merges into `staging` before the December release ([storywall#495](https://github.com/CodeGetItGR/storywall/pull/495) with guestwall-be#199) is on `main`. The owner wants this out of that release.
- On staging the server is deployed before the app, in every part that touches both. It refuses fields it doesn't know.

## Rules for every part

- `CLAUDE.md` of the repository. In guestwall-be, work in a worktree of your own: its main folder belongs to other sessions.
- **Words:** nothing from the spec's *Copy for approval* is approved yet. Each part asks for its own words in a popup, as a table with both languages, before they go in. The table under each part says which.
- **Tickets:** epic KAN-363. KAN-364 reads a design's files and draws the circus, KAN-365 is the server, KAN-366 admin, KAN-367 hosts and guests, KAN-368 the twelve other sections, KAN-369 the worded report, the checker and the starter page, KAN-370 the curtain as one of the openings (after KAN-347), KAN-371 the circus and a second design. Branches, PR titles and commits carry the key of their part.
- **Stories:** next to their component, with `visual-*` tags written on each story. Moving pictures are held still or tagged `visual-skip`.
- **Images:** `alt` is never optional. A pack without a picture's words in both languages doesn't compile.
- **SEO:** no part adds a public address. Each PR says that it checked `docs/seo-guidelines.md`.

## What the trial build found

The proof was built once as a throwaway, and the code around the later parts was read. These things weren't in the spec or were wrong in it. The spec is corrected where it was wrong.

| # | Found | Handled in |
|---|---|---|
| 1 | `SectionText` always adds the theme's font, colour and centring, which would overrule the design. A design's text is drawn on the design's own element through `ctx.renderText`, with only what the host set (`lib/designs/textStyle.ts`) | 2 |
| 2 | A text loses every attribute but its class while the host types in it. So a style's `[data-text="name"]`, and the `dz` marking itself, become classes | 2 |
| 3 | The design's outer element must not carry `.smd-invitation`, whose styles would reach the design. The app's own parts inside a design get that class on a wrapper of their own | 2, 3b |
| 4 | The app dims every button under the mouse, and on a phone that stays after a tap | 2 |
| 5 | Width units need a container around the design's outer element (`.dz_frame`) | 2 |
| 6 | The storage bucket doesn't let a page read pictures as masks. The wet edge needs a route of our own, like the fonts' | 4 |
| 7 | Our font library writes one weight per font. A font that holds all weights in one file (Playpen Sans does) is then thickened by the browser instead of drawn bold | 4 |
| 8 | A font file may be 500 KB at most. Playpen Sans as it comes is larger, so it is cut to Latin and Greek before upload | 9 |
| 9 | `textStyles` accepts only paths inside `section.data`, in the app and on the server. Texts of a design live in `section.texts` | 3a, 4 |
| 10 | The server shrinks PNG and JPEG pictures over 2560 px and rewrites them. A picture's id has to be checked against the bytes that arrive, before that | 4 |
| 11 | The theme list has no title font or colour. Today the page loads every theme in full to show them | 4, 7 |
| 12 | Duplicating a theme and the admin's feed editor write `design` and `document`, which on a design only publishing may write | 4 |
| 13 | Today's move to the plain wall drops framed photos (`photoFrame`), also a host's own. A design must keep every photo | 7 |
| 14 | A first section's pictures start loading only after the page's scripts run. The first two sections should ask for them at once | 3b |
| 15 | A pull request gets no site of its own: `vercel.json` allows only `main` and `staging`. The proof switches it on for its own branch and takes it back | 2 |
| 16 | css-tree builds and runs under Turbopack with Next 16.4.5 (tried in a small separate app). The app's own build is still to be tried | 2 |
| 17 | The two proof sections compile to 20 KB, 4 KB compressed. The whole circus has eight times the style rules, so expect about 30 KB compressed in every answer that carries it | 3b measures |
| 18 | A selector is safe only if the element it **ends** on is the design's. `body,.dz-a` and `nav:not(.dz-x)` name a design's class and still reach the app. The app checks this in `selectorSchema`, but the exported JSON Schema can't express it, so the server needs the same check in code | 2, 4 |
| 19 | The guide lets a design style the app's own parts (`.reply [data-part="form"]`). `selectorSchema` refuses those on purpose. They need a list of their own in the pack, with only the styles the guide allows on them | 3b |
| 20 | The pack's check stops at 2,000 elements and at 100 inside each other: a deeper tree crashes the check itself. The 300 KB is checked where the bytes are read | 2; bytes in 3b and 4 |
| 21 | Two texts on one line lost the space between them. An element with a space before it carries `space: true`, and the app draws one there and between the items of a list | 2; the server's shape in 4 |
| 22 | `rem` followed the app's page, and `-webkit-text-fill-color` would win over a colour the host picks. Both are refused. Letters filled with a gradient use `color: transparent` | 2 |
| 23 | A design's sections stand right inside its outer element, with nothing around each one, or `section + section` and `:nth-of-type()` stop meaning what the designer wrote. The editor's frame around a section has to keep to that too | 2, 3b |
| 24 | Two designs on one page, an invitation and a preview over it, mixed their rules and movements. A pack now carries an `id`, and its styles only count inside its own frame | 2; the server's shape in 4 |
| 25 | A text box grows with its longest word, as in the designer's own browser. So `data-fit` must measure the room around the text, not the text's own box | 3b |
| 26 | An invitation open on a phone can get another person or another version of its design. The movements follow whatever is added, so nothing has to tell them | 2 |
| 27 | The JSON Schema can't express these checks of the pack either: a selector that starts with `>`, `+` or `~`, a grid's numbers together with its sums and variables, the length of variables written out, a list in a list, the number and depth of elements. The server needs the same code for them, or a pack sent straight to it could crash a guest's page | 4 |
| 28 | Some styles that no rule catches still take a browser minutes, for example columns one pixel high around something very tall. Only an admin could upload one, and only on purpose. Drawing the design before Publish finds them, so that drawing gets a time limit. Big grids are slow only in Safari | 6 |
| 29 | On a page the server drew, what is on screen when the scripts start counts as seen, or it would flash and come in again. The cover's `data-appear` behind a closed opening must not be counted then | 5 |
| 30 | A text under something the design paints over it couldn't be tapped by the host. While editing, taps go through what is only painted. An element with content of its own still takes the tap, so the guide asks for `data-decor` on it. The report could name such texts | 2; 6 |
| 31 | On paper, sections the reader never scrolled to have no painted background: the browser prints before those pictures arrive. If the invitation gets a print button, it has to load them all first | not planned |
| 32 | The frame's cut was first made with `clip-path`, measured in Chromium only. It is now `overflow: clip` with 80 px of padding above and as much negative margin (`design.css`) | 2 |
| 33 | A new version of a design waits until the host closes the text they are typing in, or their caret would jump. The code knows a new version from another design by the pack's name (`useDrawnVersion`). If two designs may have the same name, give `DesignRoot` the theme's id as its key | 3b |

## The shapes the parts share

Later plans use these names. A part that must change one changes it here first.

### The pack (`lib/designs/format.ts`, from 2, finished in 3a)

```ts
export type DesignPack = {
    format: 1;
    id: string; // 10 hex characters, made from the rest of the pack. Ties its styles to its own frame
    name: string;
    fonts: { title: string; body: string };
    colors: Record<'text' | 'primary' | 'secondary' | 'buttonBg' | 'buttonText' | 'page', string>;
    texts: Partial<Record<DesignSectionName, Record<string, DesignWords>>>;
    labels: Record<string, DesignWords>;
    pictures: Record<PictureId, DesignPicture>; // 'p-' and 20 hex characters of the file's SHA-256
    sections: Partial<Record<DesignSectionName, DesignNode>>;
    rules: DesignRule[];
    movements: DesignMovement[];
    // New in 3a.
    opening?: { id: 'curtain'; pictures: { curtain: PictureId; trim?: PictureId }; text?: DesignWords };
};
```

`card`, `eventTypes` and `name` of `design.json` fill the theme's row at the first upload only. The compiler returns them beside the pack.

### What compiling returns (`lib/designs/compile/compileDesign.ts`)

```ts
export type CompiledDesign = {
    pack: DesignPack | null; // null while something must be fixed
    problems: DesignProblem[]; // { code, section?, detail? }
    files: Record<PictureId, string>; // each picture's path in the zip
    details: { name: string; eventTypes: SetupEventType[]; card: { picture: string; color: string } } | null; // new in 3a
};
export type DesignReport = { errors: DesignProblem[]; warnings: DesignProblem[] };
```

Problems are codes with details, never sentences. The admin page and the kit turn them into words.

### Sections (`lib/designs/contract.ts`, 3a)

```ts
type Place = { kind: 'text' | 'photo' | 'app'; name: string };
export type SectionRule = {
    // The app's sections it draws. A module's block by its module, for example 'feedModule:SCHEDULE'.
    draws: readonly string[];
    // The field that already stores its heading, or null: then it is texts.heading.
    headingField: string | null;
    must: readonly Place[];
    may: readonly Place[];
    list?: { name: 'people' | 'items' | 'colors'; must: readonly Place[]; may: readonly Place[] };
    // Groups of the pencil's sheet that only pick a layout. Left out while the design draws the section.
    layoutGroups: readonly string[];
};
export const SECTION_RULES: Record<DesignSectionName, SectionRule>;
// The design's section that draws one of the event's; 'plain' when the design has none for it.
export function designSectionFor(section: InvitationSection, pack: DesignPack): DesignSectionName;
```

A test goes through every type in `lib/invitation/sections.ts` and fails when one is neither drawn nor `plain`. That is what makes "a section can't be missing" true for sections added later.

### A design's own texts on a section (`lib/invitation/sections.ts`, 3a)

```ts
// Beside data, style and textStyles. What the host wrote over the design's words, by name.
texts: z.record(nameSchema, z.string().max(2000)).optional()
```

`textStyles` also accepts `texts.<name>`. `readTextField`, `setTextField` and `resolveTextField` read and write that path. An empty string is stored and means "removed".

### Drawing (3b)

```ts
// hooks/useFeedTop.ts, on FeedTopView. Null for painted themes and the plain feed.
design: { pack: DesignPack; urls: Readonly<Record<PictureId, string>> } | null;

// components/feed/layout/FeedDesignTop.tsx, the design's twin of feedLookParts in FeedLookTop.tsx.
export function designParts(view: FeedTopView): FeedTopParts;

// lib/designs/values.ts: what every place shows.
export type DesignValues = {
    texts: Record<string, DesignText>; // { shown, path? }
    photos: Record<string, DesignPhoto>; // { url, alt, crop, path? }
    lists: Record<string, DesignItem[]>; // { id, kind?, now?, color?, texts, photos }
    // The app parts with something to show, so data-if can ask.
    apps: ReadonlySet<string>;
};
```

### Server answers (4)

| Answer | Gains |
|---|---|
| `FeedLayoutDto`, `InvitationThemePublicDto` | `pack`: the live version's, or null |
| `InvitationThemeCardDto` | `kind`, `titleFont`, `titleColor` |
| `InvitationThemeAdminDto`, `InvitationThemeSummaryDto` | `kind`, `eventTypes`, `liveVersion` (number or null) |
| `InvitationFontDto`, `ThemeFontAdminDto` | `variable` |

```java
record InvitationDesignCreateDto(String name, String slug, List<String> eventTypes) {}
// POST /{id}/versions is multipart: "pack" and "report" as JSON, "file" as the zip.
record InvitationDesignVersionDto(UUID id, int number, String createdBy, Instant createdAt, Instant publishedAt,
                                  boolean live, long fileBytes, int errors, int warnings) {}
record InvitationDesignVersionDetailDto(InvitationDesignVersionDto version, Map<String, Object> pack,
                                        Map<String, Object> report, Map<String, String> pictureUrls) {}
record InvitationDesignPublishDto(int revision) {} // the theme's, checked as in today's save
```

### Shared files

Two parts change each of these. The later one starts from the merged version of the earlier.

| File | Parts |
|---|---|
| `lib/designs/contract.ts`, `lib/designs/format.ts` | 2, 3a, then only with a note here |
| `components/designs/DesignNode.tsx` | 2, 3b, 5 |
| `hooks/useFeedTop.ts` | 1, 3b |
| `hooks/useFeedOpening.ts`, `lib/openings/*` | 1, 5 |
| `lib/feedThemes.ts`, `components/feed/edit/*` | 7 only |
| `messages/el.json`, `messages/en.json` | 5, 6, 7: each in its own block |

---

## Part 1: openings merged

The session «Envelope opening invitation animation» owns it: 68 commits here and a small server branch. Before part 5, check that both are in `staging` with `git merge-base --is-ancestor`. On 27 December it conflicts with `staging` in `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`, `components/publicFeed/PublicFeedContent.tsx` with its test, and `hooks/useMyRoleSheet.ts` with its test.

**Done when** both branches are on `staging` and an event there opens with the envelope.

## Part 2: the proof

`docs/superpowers/plans/2026-12-27-invitation-designs-proof.md`: «Ο θίασός μας» and the godparents, from the designer's files to a page on phones.

**Done when** the owner and the designer said yes on a real iPhone and an older Android.

### What the phones said

The owner opened the link on 27 December 2026: "it looks nothing like the one we gave you. It only has a couple sections." The trial held one of the page's eleven sections. Their decision: build the whole circus on the trial page first, with sample details (`2026-12-27-invitation-designs-circus.md`). That plan pulls the drawing halves of parts 3b and 5 forward. What stays in those parts: reading a real event, saving, the checker, and the shared openings layer.

On 28 December 2026 the owner answered for both, about the whole circus: "Everything looked great on our phones." The part is done, and the first working version (KAN-364 to KAN-367, for the circus only) may start.

| Date | Phone | Who | Result |
|---|---|---|---|
| 28 December 2026 | Theirs, models not named | The owner and the designer | Yes |

## Part 3a: the stored shapes

One PR with no visible change. It fixes what gets stored, so the server can start.

**Files**

| File | Change |
|---|---|
| `lib/designs/contract.ts` | All 24 sections of the spec's table, every mark, the svg elements |
| `lib/designs/format.ts` | `opening`, svg elements with their allowed attributes, `designFileSchema` made strict |
| `lib/invitation/sections.ts`, `lib/invitation/textEditing.ts` | `texts`, its paths, the `game` section (no data, one per event) |
| `lib/invitation/newSection.ts`, `lib/feedLayout.ts` | `createSection('game')`, `PAID_FEED_SECTION_TYPES` |
| `components/saveMyDate/invitation/InvitationRenderer.test.tsx` | `game` in the lists at its top: it draws nothing without a design |
| `scripts/save-my-date/export-json-schema.ts` | Also writes `design-pack.schema.json`, and `design-row.json`: a plain `design` and `document` for a design's row, from `wallThemeDesign()` |

**Tests:** the types test above. A layout with `texts` and `game` is read, saved and read again unchanged. `textStyles` on `texts.hint` is accepted, on a missing name refused. The exported schema accepts the proof's pack and refuses one with a `<` in a style.

**Rollback:** from the first published design on, an older app must keep reading `texts` and `game`. The release after this one is therefore the oldest it may go back to. Write that in the release PR.

**Done when** merged, and the exported files are handed to part 4.

## Part 3b: drawing every section, and the checker

**Files**

| File | Job |
|---|---|
| `lib/designs/compile/zip.ts` | Opens the zip with `fflate`: only allowed names, no `../`, stops at 10 MB packed and at 40 MB unpacked, before unpacking the rest |
| `lib/designs/compile/svg.ts`, `appParts.ts` | Drawings inside the page. Styles on `[data-part]`, limited to the spec's list |
| `lib/designs/compile/problems.ts` | Every line of the spec's report that reading the file can find |
| `lib/designs/values.ts` with `lib/designs/values/{people,dates,lists,photos,modules}.ts` | What every place shows |
| `lib/designs/startingWords.ts` | The app's starting words in both languages, with earlier wordings from git history. Its test compares it with `messages/*.json` |
| `components/designs/parts/` | One file per app part: `RsvpPart`, `RsvpLinkPart`, `SessionReplyPart`, `CalendarPart`, `MapPart`, `LinksPart`, `GiftDetailsPart`, `ExtrasPart`, `ContentPart` (what `plain` holds). Each wraps today's component in `.smd-invitation` and names its pieces with `data-part` |
| `components/designs/DesignSection.tsx`, `DesignNode.tsx` | Lists by name, `data-if`, looks by kind, photos. The first two sections ask for their pictures at once |
| `components/designs/DesignSectionBoundary.tsx` | A section that fails is drawn with `plain` and reported to Sentry |
| `components/feed/layout/FeedDesignTop.tsx`, `FeedTop.tsx`, `hooks/useFeedTop.ts` | The seam. `FeedDesignTop` is a chunk of its own, loaded only for an event with a design, in Invitation mode |
| `lib/designs/samples.ts` | The five sample events of the report |
| `components/designs/kit/`, `scripts/designs/build-kit.ts` | `design-kit.js` from the same source with esbuild, written to `docs/designs/design-kit.js` |
| `docs/designs/starter/` | One plain design with every section, first as this part's test design. Part 8 finishes it for the designer |

**Decisions**

- A pack is checked with `designPackSchema` when it reaches the page. One that fails, or has a newer format, draws the plain look with all the content, and Sentry hears of it.
- Social Feed mode stays the app's. It takes the design's colours and fonts from the row's `design`, as from a painted theme.
- `[data-part]` styles become rules under a layer below the app's own, so a form can be dressed but not hidden.

**Measure before merging:** the app's drawing code (goal: 25 KB compressed), and how much the page's HTML grows with the starter design. If the pack adds more than 60 KB compressed to the page, stop and ask: the other way is to load the pack from its own cached address by version, which changes part 4.

**Tests:** the spec's *Compiler*, *Containment* and *Drawing* lines. The "what shows" table in both languages. The guide's example compiles with no problem, and its sections table equals `SECTION_RULES`.

**Done when** the starter draws in a story as guest, host, signed out and in English, and the designer opened his page with `design-kit.js` and read the report.

**Words to approve:** the report's lines, first shown here by the kit.

## Part 4: server

**guestwall-be**, under `src/main/java/event_social_media/`:

| File | Change |
|---|---|
| `resources/db/migration/V244__invitation_design_packs.sql` | The spec's storage table, `theme_fonts.variable`, and one row per theme in `invitation_theme_event_types`. V244 is free on 27 December: check again |
| `model/invitation/InvitationTheme.java`, `InvitationThemeKind.java`, `InvitationDesignVersion.java` | `kind`, `liveVersionId`, the event types, the version |
| `repository/invitation/*` | Lists and `findCardThumbs` go through the event types table. `nextSortOrder` too |
| `controller/invitation/InvitationDesignAdminController.java`, `service/invitation/InvitationDesignAdminService.java` | The spec's calls. Every one is audited, with new `AdminAuditAction.INVITATION_DESIGN_*` values |
| `service/invitation/InvitationDesignValidator.java` | `design-pack.schema.json`, every picture exists on the theme, both fonts are in the library, and the style values are checked again in code |
| `service/invitation/InvitationDesignRow.java` | At publish: fills `design-row.json` with the pack's colours and fonts |
| `service/invitation/InvitationThemeAdminService.java` | On a design: a picture's id must be `p-` and the hash of the bytes that arrived. `design` and `document` can't be saved, duplicating and the feed editor's save are refused. `deleteAsset` counts every kept version |
| `service/invitation/InvitationCatalogueService.java`, `controller/invitation/InvitationCatalogueController.java` | `designs=true` on the list and on one theme, and the card's new fields. Without it a design is left out of the list and is 404 alone, so the public pages, and an app from before the release, never see one |
| `service/invitation/InvitationDraftService.java` | The standalone editor can't start on a design or switch to one |
| `service/event/EventFeedLayoutService.java` | `pack`, its pictures' addresses, and the current theme is accepted whatever its status |
| `service/event/FeedLayoutRules.java`, `service/invitation/InvitationFormatValidator.java` | `game` is a paid type. `textStyles` accepts `texts.*` |
| `controller/invitation/InvitationDesignPictureController.java` | `GET /api/invitation-designs/{themeId}/pictures/{assetId}`: the bytes, cached for good, for the live and kept versions only |
| `service/theme/ThemeFontPipeline.java`, `SfntFont.java`, `Woff2Cmap.java`, `model/theme/ThemeFont.java` | A font with an `fvar` table is stored as `variable` |

**storywall**, one small PR after it:

| File | Change |
|---|---|
| `app/api/design-pictures/[themeId]/[pictureId]/route.ts` | A copy of the fonts' route for pictures. Only ids of the form `p-…` |
| `lib/invitation/uploadedFonts.ts` | `font-weight: 1 1000` for a `variable` font only |
| `lib/api/endpoints.ts`, `lib/adminInvitationThemes.ts`, the answers' types | The new calls and fields |

**Decisions**

- Members-only sections are already cut to five fields for signed-out readers, so `texts` can't leak. A test keeps it so.
- Publishing takes the theme's lock and compares `revision`, as today's save. Going back is the same call.
- The report is stored as sent. The server refuses to publish while it holds an error, and does its own checks whatever it says.
- `variable` stays false for fonts uploaded before, so nothing that hosts have today changes its look.

**Tests:** the spec's *Server* line, on PostgreSQL. Also the migration on a copy with today's themes, a layout answer before and after publishing, an old app's request for the list and for a design by name, and a standalone draft on a design.

**Done when** both are on staging, and every painted theme there looks and saves as before.

## Part 5: interactions and the curtain

**Files**

| File | Job |
|---|---|
| `lib/designs/runtime/{box,scroll,letters,fit,dust}.ts` | One mark each, all started by `useDesignRuntime` |
| `lib/designs/runtime/game.ts`, `hooks/useDesignGame.ts`, `lib/designs/bestScore.ts` | The tap game. The best score is kept on the device, per event |
| `components/designs/parts/{GameStart,WishForm,WishLinks,ScrollButtons}.tsx` | The app parts that belong to an interaction. The form saves through `useCreateWishbookEntry` |
| `components/openings/CurtainOpening.tsx`, `lib/openings/{openings,openingNames,registry,openingLook}.ts` | `curtain` as a fifth opening, with the design's pictures and line |
| `hooks/useFeedOpening.ts`, `useFeedOpeningPreview.ts` | The spec's table of saved choices. `openingOf` gets the design's own as its default |
| `lib/designs/runtime/watch.ts` | On the cover, `data-appear` waits for the opening's tap |

**Decisions**

- Letters are split after the page is ready, and the text itself stays in the element's name for screen readers. Nothing is split in edit mode.
- The game's pictures are buttons in a list with a fixed number of places, so a screen reader isn't flooded.
- «Stars fly later than the tap», as in the designer's page, isn't in format 1. If he wants it after the proof, it is a style variable (`--burst-wait`) read when the stars start.

**Tests:** the spec's *Interactions* line, and the curtain's table with a saved opening, none saved, and a design without the pictures.

**Words to approve:** the four rows of *Hosts and guests* in the spec's copy. The game's name is used again in part 7.

**Done when** the starter's game, box, wishes and curtain work by touch, by keyboard and with movement off, in Chromium and WebKit.

## Part 6: admin

Desktop first, following the admin section of `CLAUDE.md`: a table, a drawer and a page, no form above a list.

**Files**

| File | Job |
|---|---|
| `app/(main)/(admin)/admin/save-my-date/designs/[designId]/page.tsx` | Thin page, admin's client-side data as on the other admin pages |
| `components/admin/saveMyDate/designs/` | `DesignPage`, `DesignHeader`, `DesignPreview`, `DesignPreviewFull`, `DesignVersionsTable`, `DesignUploadDrawer`, `DesignReportList`, `DesignPublishDialog`, `DesignDeleteDialog` |
| `hooks/useAdminDesign.ts`, `useDesignUpload.ts`, `useDesignMeasure.ts` | The versions, the upload's steps, the measured half of the report |
| `lib/designs/measure/{overflow,contrast,empty,still,heavy}.ts` | One measured warning each, from the design drawn off screen with a sample |
| `lib/designs/reportWords.ts` | A problem's code to its line in `messages/*.json`. The kit uses it too |
| `components/admin/saveMyDate/themes/*` | The badge, "Upload design", and links to a design's page instead of the theme editors |

**Upload, in order:** pick the zip, compile, measure five samples at three widths, show the report, then on Save version upload only the pictures the server lacks, then the pack with the zip. A failed picture can be tried again without starting over. A first upload makes the row first (`POST /designs`).

**Goes away here:** `app/(saveMyDate)/save-my-date/design-proof/`, `components/designs/proof/` and `public/design-proof/`. "Full screen" takes the page's place on phones. The troupe stays as a test design in `lib/designs/compile/__fixtures__/troupe/`.

**Tests:** upload from a zip to a saved version with the server mocked, each way it can stop, publish with its count, going back, deleting only what was never live. Each measured warning with a small design that causes it and one that doesn't.

**Words to approve:** the admin table of the spec's copy.

**Done when** an admin on staging uploads the starter, reads its report, opens it full screen on a phone, publishes it and goes back.

## Part 7: hosts

**Files**

| File | Job |
|---|---|
| `hooks/useFeedEditThemes.ts`, `useFeedEditThemeGrid.ts`, `useWizardSaveMyDateThemes.ts`, `useInvitationThemeCards.ts` | Ask with `designs=true`. Cards draw from the list's answer alone |
| `lib/designs/switchToDesign.ts` | `planDesignSwitch(current, pack, eventType, oldThemeImageIds)`: what changing to a design keeps and drops |
| `hooks/useFeedThemeSwitch.ts` | Uses it. The way back to a painted theme stays `planFeedThemeSwitch`, with the game hidden (`hiddenByTheme`) |
| `components/feed/edit/FeedEditTop.tsx`, `feedPreviewParts.tsx` | Edit mode and previews draw with `designParts` |
| `components/saveMyDate/editor/text/*`, `hooks/useInlineTextEdit.ts` | Typing in `texts.*`, with the design's words as the start |
| `hooks/useFeedBlockSheet.ts` | Leaves out `layoutGroups` while the design draws the section |
| `lib/feedAddList.ts`, `lib/feedSectionPreview.ts` | The game in the Add list only while the design has one. Small pictures in the design's look |
| `lib/feedPageTheme.ts`, `lib/pageTone.ts`, `lib/themeFeed.ts`, `lib/wizardThemePreview.ts` and the other readers the spec names | A test each: they take colours and fonts from a design's row |

**Decisions**

- `planDesignSwitch` isn't today's `planFeedWallSwitch`, which drops framed photos. A photo of the host's own in a frame moves to a `photo` section in the same place. The theme's own picture in it goes.
- The game is put after the nearest section that comes before it in the design, and is part of the same held pick, so Undo takes both back.
- A heading that still says the app's starting words isn't copied anywhere. It is compared when drawn, so it changes by itself with every design.

**Tests:** every row of the spec's *The same as today's themes*, on one designed and one `plain` section. Painted, design, another design, painted: no text, list or host photo is lost, for every event type and with every section on. A design updated while the host edits still saves.

**Words to approve:** none beyond part 5's. If the picker needs one, ask.

**Done when** a host on staging picks the starter in the wizard and in the Theme sheet, edits it on a phone, saves, and goes back to a painted theme with everything still there.

## Part 8: the designer's kit, finished

`docs/designs/starter/` drawn well enough to start from, with every interaction. The kit's download on the admin page, zipped by a script (`scripts/designs/build-kit.ts`), so it can't be older than the code: a test builds it and compares. The guide is read again against what was built.

**Done when** the designer's Claude makes a small new design from the kit and the guide alone, and it uploads with no error.

## Part 9: the circus, then a second design

No code. The work is in the spec's *The circus* table. `make-circus.cjs` beside the proof's plan turned the troupe's poses into `@keyframes`, and does the same for the rest.

1. Cut Playpen Sans to Latin and Greek, check that it is under 500 KB as WOFF2, and add it to the library on staging.
2. Convert the page with Claude, section by section, against the original at 390 and 1280 px. The designer looks at each movement.
3. He uploads and publishes it on staging himself, using only admin.
4. He makes a second, different design. If it needs a change in the app, that is a fault of parts 3 to 8.

**Done when** the four points under *Finished when* in the spec hold, on a real iPhone and an older Android.

## Release day

1. Server, then app, in the release PRs' order. No design is live yet, so hosts see nothing new.
2. The font, then the circus's zip, from admin on production. Look at it full screen before publishing.
3. Publish. From here the app may not go back to a version older than this release.
4. Make an event, pick the circus, edit, save, open it signed out on a phone. Then remove the event.

If the circus is wrong on production, admin hides it or goes back a version. No release is needed.

## The spec, section by section

| Spec | Part |
|---|---|
| The same as today's themes | 7, drawing in 3b |
| The file the designer makes, what each section offers, what styles may do | 2, 3a, 3b |
| Checking and compiling | 2, 3b |
| The report | 3b reads, 6 measures |
| Drawing an invitation, texts and headings | 3b, stored in 3a |
| Edit mode | 7 |
| Interactions, the curtain | 2 (tap, seen, appear, stars, pause), 5 |
| Hosts | 7 |
| Server | 4 |
| Admin | 6 |
| The designer's kit | 3b, 8 |
| Safety and failures | 2, 3b, 4 |
| Speed | 3b measures, 9 on phones |
| The circus | 9 |
| Copy for approval | asked in 3b, 5, 6 |
| Tests and checks | with each part |
| Not in this version | KAN-358 to KAN-361 |
