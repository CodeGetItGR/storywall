# Graduates as the event's top (KAN-306) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a Graduation event, the graduates replace the banner at the top in both feed modes. One list lives on the feed's cover block. The Graduates section becomes swipe cards, in its five styles, with up to three fun facts per graduate.

**Spec:** `docs/superpowers/specs/2026-11-29-graduates-top-design.md`. Read it first.

**Architecture:**
- The list moves from the `graduates` section to `feedCover.data.graduates`.
- `useFeedTop` puts that list on the render context (`ctx.graduates`) for the cards section. The cover callback in `FeedTopFrame` hands the cover section to `FeedCoverBlock`, which draws `GraduatesTop` in place of `Banner` on Graduation events.
- Edit mode reuses the person photo tools and the list settings, both pointed at the cover block.

**Tech:** Next.js / React / TypeScript, zod 4, next-intl, Tailwind, vitest + Testing Library, Storybook. Backend: guestwall-be (Spring), JSON Schema generated from zod.

**Branches:**
- storywall `claude/kan-306-graduates-top`, from staging 568cbbb5.
- guestwall-be `claude/kan-306-graduates-top`, from origin/staging, in a worktree of `C:\Users\User\IdeaProjects\event_social_media`.
- Every commit message starts with `KAN-306:` and ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

**Rules for every task** (from CLAUDE.md, binding):
- No user-facing text other than the approved strings below.
- Every visible string is localized in `messages/el.json` and `messages/en.json`.
- Every image has real alt text.
- Components stay thin: logic goes in hooks/ or lib/.
- A JSX comment goes above each visual section.
- Never `git stash`.
- Revert any `AGENTS.md` change that `next dev` makes.

**Approved copy (owner, 2026-11-29). Use exactly this, nothing else:**

| Key (under `InvitationEditor.sectionSettings`) | el | en |
|---|---|---|
| `funFacts` | Fun facts | Fun facts |
| `addFunFact` | Προσθήκη fun fact | Add fun fact |

The empty top reuses the existing `InvitationEditor.sectionSettings.addGraduate` ("Προσθήκη αποφοίτου" / "Add graduate") and says nothing else.

---

## File map

**New**
- `lib/feedGraduates.ts`: the cover's graduates and the cards' list. Holds the row split, initials, and whether the top shows graduates. Also the upgrade that moves a section's list to the cover.
- `lib/feedGraduates.test.ts`
- `components/feed/graduates/GraduatesTop.tsx`: the grid of tiles, caps, and title.
- `components/feed/graduates/GraduateTile.tsx`: one tile: photo or initials, name, degree.
- `components/feed/graduates/GraduatesEmptyTop.tsx`: the host's add tile.
- `components/feed/graduates/TossedCaps.tsx`: the decorative SVG.
- `components/feed/graduates/GraduatesTop.test.tsx`, `GraduatesTop.stories.tsx`
- `components/saveMyDate/invitation/sections/family/graduates/GraduateCards.tsx`: the swipe track.
- `components/saveMyDate/invitation/sections/family/graduates/GraduateFacts.tsx`: the numbered facts.
- `hooks/useGraduateCards.ts`: which card is in view, for the dots.
- `components/saveMyDate/editor/settings/CoverGraduatesSettings.tsx` + `hooks/useCoverGraduatesSettings.ts`: the list, fields and facts on the cover's sheet.

**Changed**
- `lib/invitation/sections.ts`: `graduateSchema.facts`, `feedCover` data, and the section's `graduates` made optional.
- `lib/invitation/photoSlots.ts`: `PHOTO_FIELDS.feedCover`.
- `lib/invitation/listEdits.ts`: the `coverGraduates` list, an `editList` that creates a missing array, and the fact edits.
- `lib/invitation/render.ts`: `RenderContext.graduates`.
- `lib/feedLayout.ts` (`readFeedLayout`): runs the upgrade.
- `hooks/useFeedTop.ts`: `ctx.graduates`.
- `lib/invitation/sectionSettings.ts` + `components/saveMyDate/editor/settings/SectionSettingsGroups.tsx`: the `coverGraduates` group.
- `hooks/useFeedBlockSheet.ts`: the group on Graduation events.
- `components/feed/layout/FeedTopFrame.tsx`: the cover callback gets the cover section.
- `components/feed/layout/FeedCoverBlock.tsx`: draws `GraduatesTop`.
- `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`: passes the cover section and the host's add action.
- `components/feed/edit/FeedEditTop.tsx`: tools for the top in edit mode.
- `components/saveMyDate/invitation/sections/family/GraduatesSection.tsx` and the five `*Graduate.tsx` items: the cards.
- `hooks/useGraduatesSettings.ts` + `GraduatesSettings.tsx`: style only.
- `components/feed/layout/feedLayout.css` / `components/saveMyDate/invitation/invitation.css`: card sizes. KAN-302's one-per-row feed rules become card rules.
- `lib/invitation/samples.ts`: the graduates sample moves to the cover.
- `messages/el.json`, `messages/en.json`: the approved keys.
- Stories: `components/feed/edit/FeedSectionPhotos.stories.tsx` graduates stories; the `SaveMyDate/Family/Graduates/*` style stories.

---

### Task 1: Schema, photo field, list edits, upgrade

**Files:** `lib/invitation/sections.ts`, `lib/invitation/photoSlots.ts`, `lib/invitation/listEdits.ts`, `lib/feedGraduates.ts` (upgrade only for now), `lib/feedLayout.ts`, tests next to each.

- [ ] **Step 1: Write the failing tests.**
  - `lib/invitation/sections.test.ts` (or the nearest existing schema test):
    - a graduate with `facts: ['a','b','c']` parses;
    - four facts fail;
    - a fact over the short-text limit fails;
    - `feedCover` with `{ graduates: [...] }` parses, with 11 graduates fails;
    - `feedCover` with `{}` still parses;
    - a `graduates` section without `graduates` parses.
  - `lib/invitation/listEdits.test.ts`:
    - `addListItem(coverId, 'coverGraduates', 'g1')` on a cover whose data is `{}` creates `graduates: [{ id: 'g1', name: '', degree: '', university: '' }]`;
    - `addGraduateFact` adds up to 3;
    - `setGraduateFact` sets by index;
    - `removeGraduateFact` removes by index and drops `facts` when empty.
  - `lib/feedGraduates.test.ts`, `moveSectionGraduatesToCover(document)`:
    - with a `graduates` section holding 2 and a cover without any: the cover gets them, the section loses its `graduates` key, and text styles under `graduates.*` move to the cover;
    - with a cover that already has graduates: the document is unchanged;
    - with no graduates section: unchanged (same reference).
  - `isPhotoField('feedCover', 'graduates.g1.photo')` is true.
- [ ] **Step 2: Run them and see them fail.** `npx vitest run lib/invitation lib/feedGraduates.test.ts`
- [ ] **Step 3: Implement.**
  - `graduateSchema` gains `facts: z.array(shortTextSchema).max(GRADUATE_MAX_FACTS).optional()`. Export `GRADUATE_MAX_FACTS = 3`. `shortTextSchema` is whatever the contact fields use; a fact is one line.
  - `feedCover: z.object({ graduates: z.array(graduateSchema).max(10).optional() }).strict()`.
  - The `graduates` section's `graduates` becomes `.optional()`. Update its comment: kept only so layouts saved before KAN-306 read, and moved to the cover on read.
  - `PHOTO_FIELDS.feedCover = ['graduates.*.photo']`.
  - In `EDITABLE_LISTS`, add `coverGraduates: { type: 'feedCover', key: 'graduates', max: 10, blank: (id) => ({ id, name: '', degree: '', university: '' }) }`.
    - In `editList` and `moveListItem`, create the array when the key is missing (`data[key] ??= []`), so the cover's optional list works.
    - `listItems` returns `[]` for a missing key on the right type.
  - Add `addGraduateFact(sectionId, graduateId)`, `setGraduateFact(sectionId, graduateId, index, text)` and `removeGraduateFact(sectionId, graduateId, index)`. They use `editSection` on any section whose data has `graduates`.
  - `lib/feedGraduates.ts`: `moveSectionGraduatesToCover(document): InvitationDocument`. It's pure and returns the same object when nothing moves. Call it in `readFeedLayout` right after `upgradeInvitationDocument`.
  - Fix every type error the optional list causes: `GraduatesSection`, `listContent.ts`, samples, and tests. `npx tsc --noEmit` must be clean.
  - `lib/invitation/samples.ts`: the sample `feedCover` holds two graduates, one with two facts. The sample `graduates` section holds only `title` and `style`.
- [ ] **Step 4:** run the tests, `npx tsc --noEmit` and `npx eslint lib hooks components`. Everything passes.
- [ ] **Step 5: Commit.** `KAN-306: graduates list on the feed cover, with up to three fun facts`

### Task 2: guestwall-be schema (separate repo, PR first)

- [ ] Create a worktree from origin/staging: `git -C C:/Users/User/IdeaProjects/event_social_media worktree add ../event_social_media-kan-306 -b claude/kan-306-graduates-top origin/staging`.
- [ ] From storywall, run `npx jiti scripts/save-my-date/export-json-schema.ts <be>/src/main/resources/invitation <be>/src/test/resources/invitation`.
- [ ] `git diff`: only the graduate `facts`, the `feedCover` data and the sample should change. Anything else means staging and the export drifted: stop and report.
- [ ] Run the backend tests that read the schema and samples: `./gradlew test --tests '*InvitationFormatValidatorTest*' --tests '*FeedLayoutRulesTest*'`. Fix fixture indexes if the sample's section count changed, as be#184 did.
- [ ] Commit `KAN-306: invitation schema with the cover's graduates and fun facts`, push, and open a PR into staging titled `KAN-306: graduates list on the feed cover`. Follow that repo's CLAUDE.md for the body. Name only KAN-306.

### Task 3: Helpers and `ctx.graduates`

**Files:** `lib/feedGraduates.ts`, `lib/invitation/render.ts`, `hooks/useFeedTop.ts`, tests.

- [ ] **Tests first:**
  - `graduateRows(n)` gives:

    | n | rows |
    |---|---|
    | 1 | `[1]` |
    | 2 | `[2]` |
    | 3 | `[3]` |
    | 4 | `[2,2]` |
    | 5 | `[2,3]` |
    | 6 | `[3,3]` |
    | 7 | `[2,3,2]` |
    | 8 | `[3,2,3]` |
    | 9 | `[3,3,3]` |
    | 10 | `[2,3,3,2]` |

    Rule: rows of 3, with rows of 2 at the edges to even out, as few rows as possible. Write the table as the test.
  - `graduateInitials('Μαρία Παπαδοπούλου') === 'ΜΠ'`, `'  ' → ''`, and one word gives one letter.
  - `coverGraduates(cover)`: the cover's graduates that have a name or a photo, in order.
  - `showsGraduatesTop(eventType, graduates)`: true only for `'GRADUATION'` with at least one.
  - `useFeedTop` (or a pure `withGraduates(ctx, cover)` in `lib/feedGraduates.ts`): `ctx.graduates` equals the cover's list.
- [ ] **Implement:**
  - `RenderContext.graduates?: readonly Graduate[]`, commented like `eventDetails`: the feed's Graduates cards read the cover's list (KAN-306).
  - In `useFeedTop`, set it from `frame.cover` with `withGraduates`. `frame` is computed after `ctx` today, so take the cover with `document.sections.find(type === 'feedCover')` before `ctx`.
- [ ] Run tests, tsc, eslint, then commit `KAN-306: the cover's graduates on the feed's render context`.

### Task 4: `GraduatesTop` and its pieces

**Files:** `components/feed/graduates/*`, tests, stories.

**Props:**
- `GraduatesTop`: `{ graduates, title, media, actions, clearPill, photoTool? }`.
  - `media` is the layout's `MediaResolver`, so `ImageRef` turns into a URL as `FamilyPhoto` does. Reuse the helper `FamilyPhoto` uses to resolve an `ImageRef`.
  - `photoTool?: (graduate, photo: ReactNode) => ReactNode` wraps each tile's photo in edit mode.
- `GraduatesEmptyTop`: `{ onAdd: () => void }`.

**Look** (match `scratchpad grad-top-mock/many.png`, which the owner approved; numbers at 375px):
- The outer wrapper is `relative w-full px-2`, like `Banner`. The inner block is `relative isolate overflow-hidden rounded-[1.5rem]`, with rows stacked and a 3px gap on the page colour.
- Row heights:
  - one row of 1: `aspect-16/11` but at least 300px;
  - a lone row of 2 or 3: 300px;
  - several rows: rows of 2 are 200px and rows of 3 are 175px.

  Use `sm:` steps to scale gently on desktop, where the feed column is about 600px wide: ×1.25.
- Tile:
  - the photo uses `object-cover` with `object-position: 50% 20%`;
  - a bottom gradient `linear-gradient(to top, rgba(20,16,12,.78), rgba(20,16,12,.08) 55%, transparent)`;
  - the name is in the title font (the class `BannerTitle` uses, `alegreya-light`) and white: 21px in rows of 1–2, 17px in rows of 3;
  - the degree is white/86% in uppercase, letter-spacing .14em, 9.5px (8.5px in rows of 3);
  - the university shows only when there is one graduate.
- No photo: background `var(--event, theme colour)`, with the initials centred in the title font at 44px in white/90%, and the name and degree below as on photo tiles.
- `TossedCaps`: an absolutely placed `svg` over the top 90px, `aria-hidden`, `pointer-events-none`, with a drop shadow `0 2px 4px rgba(0,0,0,.35)`. It draws two white caps at the top-left (rotated -20°) and top-right (rotated 22°). Copy the paths from the mockup's `cap` group.
- The title comes under the block via `BannerTitle` (with `clearPill`).
- `actions` (session and gift buttons) sit at the top right in a column, as in `BannerOverlay`. Check how `BannerOverlay` places them and match it.
- Alt for each photo is the graduate's name.
- `GraduatesEmptyTop`:
  - same outer block, 300px high, a dashed border in the ink at 25%, and the page colour;
  - centred: a `Plus` icon (lucide) and `t('InvitationEditor.sectionSettings.addGraduate')`;
  - it's a `<button>`.
- Logic goes in `lib/feedGraduates.ts` (rows, initials, sizes per row length). Components only render.
- A JSX comment goes above each section: Tiles, Caps, Title, Actions.

**Steps:**
- [ ] **Tests:**
  - 1, 2, 3, 5 and 7 graduates give the expected number of rows and tiles;
  - a graduate without a photo shows initials and no `img`;
  - photos have the name as alt;
  - `photoTool` wraps each photo;
  - the empty top calls `onAdd` and shows "Add graduate" (en messages in tests).
- [ ] **Stories** `Feed/Graduates/GraduatesTop`:
  - `One`, `Two`, `Three`, `Five`, `Seven`, `NoPhotos`, `LongNames`, `EmptyHost`;
  - photos from `.storybook/assets/graduation` (see `.storybook/invitation.tsx` `storyGraduates`), at phone and desktop width;
  - tags written on each story, never through a spread (memory: storybook tags).
- [ ] tsc, eslint, vitest. Then run Storybook (`npx storybook dev -p 6117 --no-open`) and screenshot `One`, `Two`, `Five` and `Seven` at 375px and at 1280px. Compare with the mockup and fix spacing. Stop Storybook and make sure port 6117 is free.
- [ ] Commit `KAN-306: graduates top: tiles, rows, tossed caps, host's add tile`.

### Task 5: Wire the top into the feed

**Files:** `FeedTopFrame.tsx`, `FeedCoverBlock.tsx`, `FeedPageContent.tsx`, `FeedEditTop.tsx`, tests.

- [ ] Change `cover` in `FeedTopProps` to `ReactNode | ((topArt: FeedTopArt | null, coverSection: InvitationSection) => ReactNode)`, and call it with `frame.cover`. Update the call sites and tests.
- [ ] `FeedCoverBlock` gets:
  - `graduates?: readonly Graduate[]`;
  - `media?: MediaResolver`;
  - `onAddGraduate?: () => void` (host only);
  - `graduatePhotoTool?`.

  Order:
  1. If `event.eventType === 'GRADUATION'` and `coverGraduates` isn't empty, draw `GraduatesTop`.
  2. If it's a Graduation event with no graduates and `onAddGraduate` is set, draw `GraduatesEmptyTop` + `BannerTitle`.
  3. Otherwise draw today's banner.

  Guests never get `onAddGraduate`, so they see the banner.
- [ ] `FeedPageContent`:
  - `topParts.cover` reads `coverGraduates(coverSection)` and `top.ctx.media`;
  - on the host's page (not editing) it passes `onAddGraduate={startEditing}`;
  - `guestParts.cover` passes graduates but no add action.
- [ ] `FeedEditTop`:
  - wrap `cover` so that in edit mode it receives `onAddGraduate` and `graduatePhotoTool`.
    - `onAddGraduate` adds a graduate to the cover (`addListItem(cover.id, 'coverGraduates', newId)`, with the id made like `useListSettings` makes ids) and opens the cover's sheet (`sheet.openFor(cover.id)`).
    - `graduatePhotoTool` is `(graduate, photo) => <FeedPersonPhotoTools slot={photoFieldSlot(cover.id, 'graduates.' + graduate.id + '.photo')} hasPhoto={Boolean(graduate.photo)} onRemove={blockTools.removePersonPhoto}>{photo}</FeedPersonPhotoTools>`. Check what `useFeedEditBlockTools` exposes and reuse it.
  - The tools sit stacked in the tile's top-right corner, as the Cover style's do (`feedLayout.css`, `.grad-cover .feed-photo-tools`): add an equivalent rule for `.graduates-top .feed-photo-tools`.
  - A tile with no photo gets the camera in the middle, as `FeedPersonPhotoTools` does for an empty place.
  - Previewing as a guest passes neither.
- [ ] **Tests:**
  - `FeedCoverBlock` on a Graduation event with graduates draws the tiles and no banner;
  - with none: the host sees "Add graduate", a guest sees the banner;
  - other event types are unchanged;
  - `FeedTopFrame` passes the cover section.
- [ ] tsc, eslint, vitest. Commit `KAN-306: the graduates take the banner's place on Graduation events`.

### Task 6: Editing the list on the cover's sheet

**Files:** `lib/invitation/sectionSettings.ts`, `SectionSettingsGroups.tsx`, `hooks/useFeedBlockSheet.ts`, `FeedEditTop.tsx`, `CoverGraduatesSettings.tsx`, `useCoverGraduatesSettings.ts`, messages, tests.

- [ ] Add the settings group `coverGraduates` (kind `inputs`). `TYPE_GROUPS` stays without `feedCover`: the group is added in `useFeedBlockSheet`'s `groupsOf` when `section.type === 'feedCover'` and the event is a Graduation event. Pass `eventType` into `useFeedBlockSheet` from `FeedEditTop` (`event.eventType`).
- [ ] `SectionSettingsGroups`: `case 'coverGraduates'` renders `<CoverGraduatesSettings scope={feedCoverScope} />`.
- [ ] `useCoverGraduatesSettings(scope)` mirrors `useGraduatesSettings`:
  - `useListSettings(scope, 'coverGraduates', labelOf)`;
  - `setName`, `setDegree`, `setUniversity`;
  - `facts`, `addFact`, `setFact(index)` and `removeFact(index)` using Task 1's edits;
  - `canAddFact` (fewer than 3).
- [ ] `CoverGraduatesSettings`: a `SettingsList` titled `t('sectionNames.graduates')` with add label `addGraduate`. The open graduate shows Name, Degree and University, then **Fun facts**:
  - one `SettingsTextField` per fact, labelled `1.`, `2.`, `3.` (numbers aren't copy);
  - a delete icon button per fact, whose `aria-label` is the existing delete label (find it in `InvitationEditor` messages; don't add a new one);
  - the button `addFunFact` while fewer than 3.
- [ ] Messages: add only `funFacts` and `addFunFact` from the approved table, in both files.
- [ ] **Tests:**
  - the Graduation cover sheet shows the Graduates group, and a Wedding cover sheet doesn't;
  - adding a graduate, typing a name, adding three facts, then no fourth add button;
  - removing a fact.
- [ ] tsc, eslint, vitest. Commit `KAN-306: graduates and their fun facts on the cover's settings`.

### Task 7: The cards section

**Files:**
- `GraduatesSection.tsx` and the five `*Graduate.tsx` items;
- `GraduateCards.tsx`, `GraduateFacts.tsx`, `hooks/useGraduateCards.ts`;
- `GraduatesSettings.tsx` + `useGraduatesSettings.ts`;
- `invitation.css` / `feedLayout.css`;
- tests and stories.

- [ ] `GraduatesSection` reads `ctx.graduates ?? section.data.graduates ?? []`, filtered with `graduateHasContent` as today.
- [ ] Card texts don't edit in place: the list lives on the cover. Render name, degree and university with the same tags and classes as `SectionText` would, without the editing wrapper. Find whether `SectionText` has a read-only mode, or render plain elements with the same classes. Their text styles come from defaults. Card photos get no photo tools: `FamilyPhoto` gets no slot, or a `readOnly` prop. The title stays `SectionText`, editable as today.
- [ ] `GraduateCards`:
  - a horizontal track with `overflow-x-auto snap-x snap-mandatory`, hidden scrollbar, `scroll-padding-inline: 24px`, `gap: 12px`;
  - each card is `snap-center shrink-0`, about 290px wide at phone (`w-[min(290px,78%)]`);
  - one graduate: the card is centred, with no dots;
  - dots under it (`useGraduateCards` watches which card is centred with an IntersectionObserver), drawn as `aria-hidden` dots;
  - the track has `role="region"` and an `aria-label` of the section title.
- [ ] `GraduateFacts`: an `<ol>` of the graduate's facts. The number is in the title font in the theme accent, and the fact text in the body font at 14px. It renders nothing without facts.
- [ ] The five styles at card size:
  - **Plain:** a white/surface card, `rounded-[22px]`, soft shadow, photo 250px on top, then body (name 24px title font, degree line, facts).
  - **Cap:** the Plain card with the cap decoration on the photo's top-left corner at card scale (`.grad-cap` sized to about 64px); no cap at banner scale.
  - **Stickers:** the Plain card with the stickers placed around the photo, inside the card's bounds.
  - **Polaroids:** the card is the polaroid. Square-ish photo, wide bottom margin, name in the handwriting the style already uses, degree under it, facts below.
  - **Cover:** the photo fills a 380px card, with name, degree and facts over a bottom gradient in white. Facts are capped at three short lines; long ones clamp at two lines.
  - Reuse the existing pieces and classes from `CapGraduate`, `StickerGraduate`, `PolaroidGraduate` and `CoverGraduate`. Change their layout to card scale; don't rewrite their art.
  - Remove KAN-302's one-per-row feed rules for `.graduates-block .family-godparents-list` in `feedLayout.css`; the track replaces the grid.
- [ ] `useGraduatesSettings` / `GraduatesSettings`: only the Style choices; the list is gone. Remove `addGraduate` from what the hook returns if unused; the key stays, since the top uses it.
- [ ] **Tests:**
  - cards read `ctx.graduates`;
  - facts render in order;
  - no facts gives no list;
  - each style renders a card per graduate;
  - one graduate gives no dots;
  - the settings show style choices and no list.
- [ ] **Stories:**
  - update `FeedSectionPhotos` graduates stories (Plain, Cap, CapEmpty, Stickers, Polaroids, Cover, CoverLongTexts, CoverAsGuest) to pass the graduates on the cover (`storySection('feedCover', { graduates })` plus `ctx.graduates`), with facts on two of them;
  - the `SaveMyDate/Family/Graduates/*` style stories render cards.
- [ ] tsc, eslint, vitest. Run Storybook and check every style at 375 and 1280px:
  - the next card peeks;
  - nothing spills outside the screen (measure, as the KAN-302 check did);
  - long names wrap between words.

  Stop Storybook afterwards.
- [ ] Commit `KAN-306: Graduates section as swipe cards with fun facts, in its five styles`.

### Task 8: Checks, PRs, staging

- [ ] Run the full checks: `npx tsc --noEmit`, `npx eslint .`, `npx vitest run`. All clean (warnings only where they already were).
- [ ] Run `/code-review`-style self review of the whole diff against the spec.
- [ ] Push and open the storywall PR into staging, `KAN-306: graduates as the top on Graduation events`. The body says the backend PR goes first and names only KAN-306. Bind it with `ccd_pr`.
- [ ] Send the owner the visual check report link and wait. Merging happens only with the owner's go-ahead: be first, then storywall.
- [ ] After the deploy, on staging (event "Δοκιμή αποφοίτησης KAN-302"), in both modes at phone and desktop width, as host and as guest:
  - the saved layout's graduates moved to the cover (the upgrade);
  - 1, 2, 3 and 5 graduates;
  - photo tools on the top in edit mode;
  - fun facts;
  - the cards in each style;
  - the empty top for the host and the banner for a guest.
