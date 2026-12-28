# Invitation designs, first working version: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. One helper at a time, never in parallel. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the circus goes the whole way without a release: an admin uploads the zip and publishes it, a host picks it, edits and saves, and a guest opens it.

**Architecture:** a design is an `invitation_themes` row of kind `PACK`. Its versions hold the compiled pack. The host's layout, saving, reply, wishes and photos stay today's: `FeedTopView` carries the pack, and one more set of `FeedTopParts` draws with it. Admin compiles the zip in the browser and sends pictures and pack to the server.

**Tech stack:** Next.js 16, React 19, zod 4, `fflate` (new), Spring Boot, PostgreSQL/Flyway, networknt JSON Schema.

**Read first:** the spec `docs/superpowers/specs/2026-12-26-invitation-design-packs-design.md` (Hosts, Server, Admin), the overview `2026-12-27-invitation-designs.md` (findings table and shared shapes: use those names), `CLAUDE.md` of each repository.

**Tickets:** KAN-365 server (Tasks 1 to 3 and 9), KAN-366 admin (Task 4), KAN-367 hosts and guests (Tasks 5 to 7). Commit messages start with the key.

**Where:** nothing is pushed, no pull request is opened, nothing is merged.

| Repository | Folder | Branch |
|---|---|---|
| storywall | the worktree `.claude/worktrees/design-first-version` | `claude/kan-366-design-first-version`, with the finished `claude/invitation-design-packs` merged in |
| guestwall-be | `C:\Users\User\IdeaProjects\esm-kan365` | `claude/kan-365-invitation-designs`, from `origin/staging` |

## Learnt while building

- `readDesignZip(zip)` answers `{ files, problems }` and throws `DesignZipError` only for what isn't a zip. More problem codes: `zipTooBig`, `fileName`, `fileUnknown`, `pictureWeight`, `pictureCount`.
- A stored pack loses the order of its keys (PostgreSQL's JSONB), so a default order of sections comes from `DESIGN_SECTIONS`.
- The server's `invitation-document.schema.json` also holds blocks the app no longer writes. The app's export is merged into it by hand.
- `readTextField` gives undefined for words never written over, `readText` gives `''` with the style.
- The admin preview shows no curtain: a button for it needs words of its own.
- `lib/designs/feedDesign.ts`, `components/designs/playpenFont.ts` and `components/designs/designFonts.ts` came with Task 4, not 5.

## What this version leaves out

Each of these stays in the overview's parts. None may be half built here.

| Left out | Now | Ticket |
|---|---|---|
| The 12 other sections, and `plain` | The app draws them its own way inside the design's page, in the design's colours and fonts | KAN-368 |
| Worded report, measured warnings, designer's checker | The codes, in English, with Copy report | KAN-369 |
| Designs for more than one event type | A file with more than one is refused with the code `oneEventType` | KAN-366 |
| Keeping the zip, downloading it, deleting a version, full screen, a choice of samples | Not there | KAN-366 |
| The curtain among the shared openings | The design's own curtain, once per device. A host can't choose another opening | KAN-370 |
| Designs in the new event wizard | Only in the Theme sheet of an existing event | KAN-367 |
| Fonts with every weight in the font library | Playpen Sans is built into the app, like the other built-in fonts | KAN-365 |

## Words

Only words that are approved. The owner approved these on 28 December 2026 in popups. **Any other word a person reads or hears needs a new yes: stop and say which one is missing, never write one.**

| Where | Greek | English |
|---|---|---|
| Badge in the list | Σχέδιο | Design |
| Button | Ανέβασμα σχεδίου | Upload design |
| Button | Νέα έκδοση | New version |
| Button | Αποθήκευση έκδοσης | Save version |
| Button | Δημοσίευση | Publish |
| Button | Επιστροφή στην έκδοση {n} | Go back to version {n} |
| Button | Αντιγραφή αναφοράς | Copy report |
| Field | Αρχείο zip | Zip file |
| While checking | Έλεγχος αρχείου… | Checking the file… |
| While uploading | Ανέβηκαν {done} από {total} εικόνες | {done} of {total} pictures uploaded |
| Nothing wrong | Δεν βρέθηκαν προβλήματα. | No problems found. |
| Heading over the codes | Πρέπει να διορθωθούν | Must be fixed |
| Not a zip | Το αρχείο δεν διαβάζεται ως zip. | The file can't be read as a zip. |
| Unknown font | Η γραμματοσειρά {name} δεν είναι στη βιβλιοθήκη. | The font {name} isn't in the library. |
| Heading | Προεπισκόπηση | Preview |
| Heading | Εκδόσεις | Versions |
| Columns | Έκδοση · Ημερομηνία · Μέγεθος · Κατάσταση | Version · Date · Size · Status |
| States | Πρόχειρη · Δημοσιευμένη · Παλιότερη | Draft · Live · Earlier |
| No versions | Δεν υπάρχει έκδοση ακόμη. | No version yet. |
| Publish, title | Να δημοσιευτεί η έκδοση {n}; | Publish version {n}? |
| Publish, first time | Οι διοργανωτές θα μπορούν να το επιλέξουν. | Hosts will be able to pick it. |
| Publish, one event | Θα τη δει 1 εκδήλωση. | 1 event will show it. |
| Publish, more events | Θα τη δουν {count} εκδηλώσεις. | {count} events will show it. |
| Publish, no events | Δεν το χρησιμοποιεί καμία εκδήλωση ακόμη. | No event uses it yet. |
| Audit log | Νέα έκδοση σχεδίου πρόσκλησης | Invitation design version added |
| Audit log | Δημοσίευση σχεδίου πρόσκλησης | Invitation design published |
| The game in the list of sections | Παιχνίδι | Game |
| On a design's page for guests | `PROOF_WORDS` in `components/designs/proof/proofWords.ts` (approved 27 December) | the same |

Words the app already has are reused by their key: Cancel, Close, Edit, Preview, "Preview on phone / computer" (`AdminPage.accounts.emails.previewPhone`, `previewDesktop`), statuses, event types, `AdminPage.errors.*`.

## Shapes fixed here

### In the saved layout (storywall `lib/invitation/sections.ts`, server schema)

```ts
// On every section, beside textStyles. What the host wrote over the design's words, by name.
texts: z.record(z.string().regex(/^[a-zA-Z][\w-]{0,60}$/), z.string().max(2000)).optional(),
// A section type of its own. One per event, stores nothing.
game: z.object({}).strict(),
```

- `textStyles` accepts `texts.<name>` when `<name>` has the form above, **whether or not a text is stored**: a host may colour a heading and leave its words the design's. The server accepts the same.
- `readTextField(section, 'texts.hint')` reads `section.texts?.hint`. `writeText` on such a path writes it, making `texts` when there is none. An empty string is stored and means the host removed it.
- `'game'` joins `PAID_FEED_SECTION_TYPES`, and `FeedLayoutRules.PAID_TYPES` on the server. It is not in `MULTI_INSTANCE_SECTION_TYPES`.
- Without a design, `game` draws nothing for anyone, and it isn't offered in Add section.

### What compiling returns

```ts
export type CompiledDesign = {
    pack: DesignPack | null;
    problems: DesignProblem[];
    files: Record<string, string>; // picture id -> its path in the zip
    // From design.json, for the row a first upload makes. Null when design.json can't be read.
    details: { name: string; eventType: SetupEventType; card: { picture: string; color: string } | null } | null;
};
```

`card.picture` is a picture's id. `card` is optional for now: the circus has none. New problem codes: `oneEventType`, `eventType` (unknown), `cardPicture` (not in `pictures`).

### The server's calls (all under `/api/admin/invitation-themes`, ADMIN)

| Call | Body | Answer |
|---|---|---|
| `POST /designs` | `{ name, slug, eventTypes: [one], cardColor? }` | 201 `InvitationThemeAdminDto`: status `DRAFT`, `kind: "PACK"` |
| `POST /{id}/assets?assetId=p-…` | the picture | 201 `InvitationThemeAssetDto`. For a design the id must be `p-` and the first 10 bytes of the arriving bytes' SHA-256 in hex. One it already has answers with that one (also 201), and stores nothing |
| `POST /{id}/versions` | `{ pack, report, fileBytes, cardPictureId? }` | 201 `InvitationDesignVersionDto` |
| `GET /{id}/versions` | | `{ events: number, versions: InvitationDesignVersionDto[] }`, newest first. `events` counts the feeds on this design |
| `GET /{id}/versions/{number}` | | `InvitationDesignVersionDetailDto` |
| `POST /{id}/versions/{number}/publish` | `{ revision }` | `InvitationThemeAdminDto` |

```java
public record InvitationDesignCreateDto(String name, String slug, List<String> eventTypes, String cardColor) {}
public record InvitationDesignVersionRequestDto(Map<String, Object> pack, Map<String, Object> report, long fileBytes, String cardPictureId) {}
public record InvitationDesignVersionDto(UUID id, int number, OffsetDateTime createdAt, OffsetDateTime publishedAt, boolean live, long fileBytes) {}
public record InvitationDesignVersionsDto(int events, List<InvitationDesignVersionDto> versions) {}
public record InvitationDesignVersionDetailDto(InvitationDesignVersionDto version, Map<String, Object> pack, Map<String, Object> report, Map<String, String> pictureUrls) {}
public record InvitationDesignPublishDto(@NotNull Integer revision) {}
```

`report` is `{ errors: [{code, section?, detail?}], warnings: [] }`.

### What hosts and guests get

| Answer | Gains |
|---|---|
| `FeedLayoutDto`, `InvitationThemePublicDto` | `pack`: the live version's, or null. Its pictures are in `imageUrls` / `assetUrls` |
| `InvitationThemeCardDto` | `kind`, `titleFont`, `titleColor` (null for a painted theme) |
| `InvitationThemeAdminDto`, `InvitationThemeSummaryDto` | `kind`, `liveVersion` (number or null) |
| `GET /api/invitation-themes?eventType=…&designs=true`, `GET /api/invitation-themes/{slug}?designs=true` | Only with `designs=true` does a design appear, or answer anything but 404 |
| `GET /api/invitation-designs/{slug}/pictures/{pictureId}` | New, public: the bytes, `Cache-Control` a year and immutable, `nosniff`. Also a picture of a version that isn't published yet: the admin preview draws from here, and nobody can guess its id, which is made from its bytes |

### Drawing (storywall)

```ts
// hooks/useFeedTop.ts, on FeedTopView. Null for painted themes and the plain feed.
design: FeedDesign | null;
// lib/designs/feedDesign.ts
export type FeedDesign = { slug: string; pack: DesignPack; urls: Readonly<Record<string, string>> };
// Reads the server's answer. A pack that fails designPackSchema gives null and is reported to Sentry: the feed then draws the plain look.
export function readFeedDesign(slug: string | null, pack: unknown, urls: Readonly<Record<string, string>>): FeedDesign | null;
```

Pictures the design uses as a mask come from our own address, because a browser refuses a mask from storage: `readFeedDesign` puts `/api/design-pictures/<slug>/<pictureId>` in `urls` for those (`maskedPictures(pack)`), and the server's address for the rest.

---

### Task 1: the stored shapes, and the compiler's details (storywall)

**Files:** `lib/invitation/sections.ts`, `lib/invitation/textEditing.ts`, `lib/invitation/newSection.ts`, `lib/feedLayout.ts`, every `Record<SectionType, …>` TypeScript then names, `scripts/save-my-date/export-json-schema.ts`, `lib/designs/format.ts` (`designFileSchema`), `lib/designs/compile/compileDesign.ts`, `problems.ts`, their tests; `messages/{el,en}.json` for «Παιχνίδι» / "Game" where the section names live.

- [x] Failing tests: a layout with `texts` and a `game` parses, and is equal after `JSON.parse(JSON.stringify())`; `texts.hint` styled without a stored text is accepted; `texts.` and `texts.a b` are refused; `texts` over 2,000 letters is refused; `readTextField`, `writeText` and `resolveTextField` on `texts.hint`, with no `texts` yet, with one, and with an empty string; two `game` sections are refused.
- [x] Build it. `tsc` names every list a new section type belongs to. In each, `game` draws nothing without a design, has no fields in the pencil's sheet, and isn't offered in an Add list.
- [x] Failing tests for `details`: the circus gives `{ name: 'Το τσίρκο', eventType: 'BAPTISM', card: null }`; two event types give `oneEventType`; `"CIRCUS"` gives `eventType`; a card naming a missing picture gives `cardPicture`.
- [x] Build it. The kept circus (`keptDesign.json`) must not change: `pack` and `files` stay the same.
- [x] The export also writes `design-pack.schema.json` (`designPackSchema`) and `design-row.json`: `{ design, document }` for a design's row before and after publishing, from `themeOf` (moved out of `hooks/useProofDrawing.ts` into `lib/designs/designTheme.ts` as `designTheme(pack)`) and a document with no sections beyond what the document schema demands. `z.toJSONSchema` can't express the refinements: that is Task 9's work. Test: the circus's pack passes the exported schema with a JSON Schema validator already in `node_modules` (ajv), and a pack with an extra key fails.
- [x] All tests, `tsc`, `eslint`, `prettier`. Commit `KAN-365: …`.

### Task 2: the server keeps and publishes designs (guestwall-be)

**Files**

| File | Job |
|---|---|
| `resources/db/migration/V244__invitation_design_packs.sql` | Below. Check again that 244 is free |
| `resources/invitation/{invitation-document,theme-design,design-pack}.schema.json`, `design-row.json` | From Task 1's export |
| `model/invitation/InvitationThemeKind.java`, `InvitationTheme.java` (`kind`, `liveVersionId`), `InvitationDesignVersion.java` | |
| `repository/invitation/InvitationDesignVersionRepository.java` | |
| `service/invitation/InvitationDesignAdminService.java`, `controller/invitation/InvitationDesignAdminController.java`, the DTOs above | |
| `service/invitation/InvitationDesignValidator.java` | Schema, the pack is at most 300 KB as JSON, every picture exists on the theme. Task 9 adds the rest |
| `service/invitation/InvitationDesignRow.java` | The row's `design` and `document`: from `design-row.json`, with the pack's five colours and two fonts, and `document.themeId = "design-" + a random id` made when the row is. Publishing changes `design`, never `document` |
| `service/invitation/InvitationThemeAdminService.java` | See below |
| `model/audit/AdminAuditAction.java` | `INVITATION_DESIGN_VERSION_ADDED`, `INVITATION_DESIGN_PUBLISHED`; details: slug and version |

```sql
ALTER TABLE invitation_themes
    ADD COLUMN kind VARCHAR(16) NOT NULL DEFAULT 'PAINTED',
    ADD COLUMN live_version_id UUID,
    ADD CONSTRAINT invitation_themes_kind_check CHECK (kind IN ('PAINTED', 'PACK'));

CREATE TABLE invitation_design_versions (
    id           UUID        PRIMARY KEY,
    theme_id     UUID        NOT NULL REFERENCES invitation_themes (id) ON DELETE CASCADE,
    number       INTEGER     NOT NULL,
    pack         JSONB       NOT NULL,
    report       JSONB       NOT NULL,
    file_bytes   BIGINT      NOT NULL,
    created_by   UUID,
    published_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT invitation_design_versions_number_key UNIQUE (theme_id, number)
);

ALTER TABLE invitation_themes
    ADD CONSTRAINT invitation_themes_live_version_fk FOREIGN KEY (live_version_id)
        REFERENCES invitation_design_versions (id),
    ADD CONSTRAINT invitation_themes_painted_no_version CHECK (kind = 'PACK' OR live_version_id IS NULL);
```

**Rules**

- A version's number is one past the design's highest, taken under `lockById`.
- Publishing: under `lockById`; a stale `revision` is today's 5201; a version whose report has an error is refused; the row gets `design` and `document`, `live_version_id`, `revision + 1`; the version gets `published_at = now` each time. The first publish (no live version before) turns `DRAFT` into `ACTIVE`. Any other status stays: a hidden design stays hidden. `InvitationThemeSavedEvent` as on a save. Going back is the same call.
- `InvitationThemeAdminService.update` on a design saves name, slug, status, sort order, card and listing fields, and **keeps the row's own `design`, `document`, `feedDocument` and event type** whatever the request holds. Status `ACTIVE` without a live version is refused with a 400.
- `updateFeedDocument` and `duplicate` on a design: refused with a 400. Every call of the design service on a painted theme: 404.
- `uploadAsset` on a design: the id rule of the table above, before the image pipeline runs. A painted theme keeps today's rules.
- `validator.usedAssetIds(theme)` for a design adds the pictures of **every** version, so none can be deleted or left out.
- `cardPictureId` of a version fills `card_thumb_asset_id` when the row has none.
- A pack's picture is anything named in `pack.pictures`.

- [x] Failing tests, on PostgreSQL (`PostgresTestBase`) for the migration, the lock and the number, with the web layer for the rest, as `InvitationThemeAdminControllerTest` does. One test per rule above, plus: a guest and a host get 403 on every call; the exported circus pack (kept in `src/test/resources/invitation/circus-pack.json`) is stored and comes back equal; a pack with a missing picture is refused by name; today's painted theme tests pass unchanged.
- [x] Build it. `./gradlew test`. Commit.

### Task 3: hosts and guests get the pack (guestwall-be, and storywall's picture route)

**Files (server):** `InvitationCatalogueController`, `InvitationCatalogueService`, `InvitationThemeCardDto`, `InvitationThemePublicDto`, `EventFeedLayoutService`, `FeedLayoutDto`, `FeedLayoutRules`, `InvitationFormatValidator`, `InvitationDraftService`, `controller/invitation/InvitationDesignPictureController.java`, `SecurityConfig`, `StorageService` only if `openObject` isn't enough.
**Files (storywall):** `app/api/design-pictures/[slug]/[pictureId]/route.ts` with its test, the answers' types.

- `FeedLayoutRules.PAID_TYPES` gains `game`. It is refused as members only? No: like any Save my date section it may be.
- `InvitationFormatValidator`: a `textStyles` path `texts.<name>` of the right form is always fine.
- `EventFeedLayoutService.save` accepts the event's **current** theme whatever its status, painted or not. Another theme must be `ACTIVE` as today. Today a host whose theme an admin hid can't save at all.
- `toDto` sends `pack` and every picture of it. The live version is read with one query. A design without a live version (it can't be on a feed) sends null.
- `InvitationDraftService`: a draft can't start on a design (404, as for an unknown theme) or switch to one.
- Without `designs=true`: the list leaves designs out, and a design's own page is 404. The public pages of the app don't ask for them.
- The picture route answers 404 for a painted theme, for a picture the design doesn't have, and for anything malformed, before any lookup.

- [x] Failing tests: one per line above; a layout answer before a publish, after it, and after going back; the public feed's answer has the pack; an anonymous request reads a masked picture.
- [x] Build it, both repositories. All tests of both. Commit in each.

### Task 4: admin uploads, looks and publishes (storywall, KAN-366)

Desktop first, as `CLAUDE.md` says for admin: slate, table, right-side drawer, one confirmation dialog. Load `design:design-system` before building.

**Files**

| File | Job |
|---|---|
| `lib/designs/compile/zip.ts` | `readDesignZip(file: File): Promise<Map<string, Uint8Array>>` with `fflate`: the design at the top or inside one folder; folders, `__MACOSX` and dot files skipped; `../` or a leading `/` refused; stops over 10 MB packed or 40 MB unpacked. Throws `DesignZipError` |
| `hooks/useDesignUpload.ts` | One state: `idle · checking · report · uploading · failed`. Steps: read the zip, compile, check that both fonts are known, then on Save version make the row if there is none, upload what the server lacks (three at a time), then the version. A failed picture can be tried again by pressing Save version again |
| `hooks/useAdminDesign.ts` | The versions, one version, publish. Keys beside `adminInvitationThemeKeys` |
| `components/admin/saveMyDate/designs/DesignUploadDrawer.tsx`, `DesignReport.tsx` | The drawer and the codes, with Copy report |
| `components/admin/saveMyDate/designs/DesignPage.tsx`, `DesignPreview.tsx`, `DesignVersionsTable.tsx`, `DesignPublishDialog.tsx` | The design's page |
| `app/(main)/(admin)/admin/save-my-date/designs/[designId]/page.tsx` | Thin, prefetched and hydrated like the themes page |
| `InvitationThemesPanel`, `InvitationThemeRow`, `InvitationThemeDrawer` | The button beside "New theme", the badge. On a design the eye and the brush are one link to its page, and the drawer has no Duplicate and no theme editors |
| `lib/adminInvitationThemes.ts`, `lib/api/endpoints.ts`, `lib/routes.ts`, the audit log's words | |

- The preview draws the version chosen in the table (the newest at first) with the trial's sample event as a guest sees it, in a frame of a phone (390 px) or a computer. It is drawn from the saved version's own answer, so what is seen is what would be published. No curtain and no iframe.
- Publish shows on every version that isn't live. On one that was live it reads «Επιστροφή στην έκδοση {n}».
- A first upload names the row from the file and makes the slug from it (`slugifyThemeName`, `uniqueThemeSlug`), then goes to its page. A new version changes neither.
- Any refusal by the server shows today's `AdminPage.errors.*` line.

- [x] `npm install fflate` (the owner said yes to packages).
- [x] Failing tests: the zip rules, on zips made in the test; upload from the real circus files to the saved version with the server mocked, and each way it stops; a second upload sends only the new pictures; publish with 0, 1 and 7 events; going back; the row of a design in the list.
- [x] Build it, with stories for the drawer in each state, the page and the dialog (`visual-*` tags on each).
- [x] Look at it at 1440 and 390 px. All checks. Commit.

### Task 5: an invitation drawn with a design (storywall, KAN-367)

**Files:** `lib/designs/feedDesign.ts`, `lib/designs/maskedPictures.ts`, `hooks/useFeedLayout.ts`, `lib/feedLayout.ts` (`readFeedLayout`), `hooks/useFeedTop.ts`, `components/feed/layout/FeedTop.tsx`, `components/feed/layout/FeedDesignTop.tsx`, `components/designs/feed/*` (one file per section that needs more than values), `lib/designs/values/*`, `components/feed/rsvp/InvitationRsvp.tsx`, `components/publicFeed/PublicFeedContent.tsx`, `hooks/usePublicFeedView.ts`, `components/saveMyDate/invitation/invitationFonts.ts`.

- `FeedTop` loads `FeedDesignTop` with `next/dynamic` when `view.design` is set and the page is in Invitation mode. Painted themes and the plain feed load nothing new.
- `designParts(view): FeedTopParts`. Every section the pack has is drawn by `DesignSection` with the event's own data. The list of who draws what is `designSectionFor(section)`:

| Saved section | Design's |
|---|---|
| `feedCover`, `invitation`, `countdown`, `parentsPhoto`, `godparents`, `locations`, `gallery`, `gift`, `feedRsvp`, `game` | `cover`, `invitation`, `countdown`, `parents`, `godparents`, `places`, `photos`, `gift`, `rsvp`, `game` |
| `feedModule` with the schedule, with the wishbook | `schedule`, `wishes` |
| Anything else, or a section the pack lacks | The app's own drawing, in a wrapper with `.smd-invitation`, `INVITATION_FONT_CLASSES` and the design's colours and fonts |

- The cover's edit pencil and the Invitation / Social Feed switch stay over the design's cover, as over today's.
- The sections stand directly inside `DesignRoot` with nothing around each (finding 23). `FeedTopFrame` puts its rows between them, so the design gets a frame of its own instead of `FeedTopFrame`, with the same order, locks and empty rules, taken from `view.frame`.
- `DesignRoot` spans the page's width: it carries `FEED_BANDS_CLASS`. The date row under a signed-out cover is left out.
- Values come from what the feed already loads, never from a second request: event, sessions, gallery photos, wishes. Rules for empty sections stay today's (`useFeedTop`).
- Headings: `headingOf(section)` in `lib/designs/values/headings.ts` says where each is stored (`parentsTitle`, `godparentsTitle`, `countdown.label`, `gift.title`, `gallery.title`, otherwise `texts.heading`) and which starting words count as untouched, in both languages. Its test compares the list with `messages/*.json`. Every other text of a design is `texts.<name>`: shown is what is stored, else the design's words in the viewer's language; an empty stored text isn't drawn.
- The reply: today's `rsvp` content (all five views, member and signed out) inside `DesignSection`'s `rsvp` part. `InvitationRsvp` drops its own title there and marks its pieces with `data-part`, as `RsvpPart` does.
- Wishes: today's data and the app's form for who may write today. The game: `eventId` is the event's id. The gift, map and calendar as on the trial page, with the event's data.
- The curtain: for guests, once per device and event (`localStorage`, the way today's «once» flags are kept), never while editing, in previews, with movement off, or when the design has none. The words are `PROOF_WORDS`, moved to `messages/*.json` unchanged.
- Playpen Sans joins `invitationFonts.ts` with weights 400, 600 and 800, Greek and Latin, not preloaded. It isn't added to the hosts' font list.
- A pack that can't be read, or a section that throws, never takes the page down: the plain look with all the content, and Sentry hears of it.

- [x] Failing tests: the table above, one test per row, for a member and signed out; a heading untouched, changed, removed, in both languages; locks; empty sections for a guest and for a host; Social Feed mode has no design; a broken pack; `maskedPictures` through a variable; the curtain's «once».
- [x] Build it, with stories: the circus as a member, signed out, in English, and with sections it doesn't have.
- [x] Check the painted looks didn't move: their stories and tests unchanged, and the page of a painted theme loads no new file.
- [x] All checks. Commit.

### Task 6: a host picks a design (storywall, KAN-367)

**Files:** `hooks/useInvitationThemeCatalogue.ts`, `hooks/useInvitationThemeCards.ts`, `hooks/useFeedEditThemes.ts`, `lib/feedThemeSwitch.ts`, `lib/feedThemes.ts`, `lib/designs/switchToDesign.ts`, `lib/invitation/themePreview.ts`, `lib/feedAddList.ts` and the Theme sheet's cards.

- The hosts' lists ask with `designs=true`. Only the Theme sheet and Theme page do, not the wizard and not the public pages. A design's card draws from the list's answer alone, with `titleFont` and `titleColor`: its pack isn't loaded until it is picked.
- `planDesignSwitch(current, pack, themeId, eventType, oldThemeImageIds): InvitationDocument`:
  1. every section, text, list, photo of the host's own, order, visibility and `texts` stay;
  2. the old theme's pictures, frames, transitions, text styles and page colour go, as in `planFeedWallSwitch`;
  3. a host's own photo in a `photoFrame` becomes a `photo` section in the same place. The theme's own picture there goes with its frame;
  4. when the pack has a `game` and the layout has none, one is added after the nearest section that comes before the game in the design's page. One hidden by a theme change shows again;
  5. `document.themeId` is the design's.
- Leaving a design: `planFeedThemeSwitch` and `planFeedWallSwitch` as today, with the game hidden (`hiddenByTheme`).
- The picked design is held until Save with the same undo as a painted theme, and is drawn at once.
- «Παιχνίδι» is in Add section only while the event's design has a game and the layout has none.

- [x] Failing tests: each numbered rule; painted → circus → painted and wall → circus → wall lose no text, list or photo, for a baptism with every section on; undo; saving sends what the server's rules accept (`FeedLayoutSaveRequest` with `themeSlug`).
- [x] Build it. All checks. Commit.

### Task 7: a host edits on a design (storywall, KAN-367)

**Files:** `components/feed/edit/FeedEditTop.tsx`, `feedPreviewParts.tsx`, `FeedEditBlock`, `components/designs/DesignRoot.tsx`, `DesignNode.tsx`, `lib/designs/values/types.ts` (`DesignedSection` = every section), `hooks/useFeedBlockSheet.ts`, `lib/feedSectionPreview.ts`.

- Edit mode draws with `designParts` in `FeedEditTop`, inside today's frame around each block: select, move, hide, delete, pencil, undo, Save.
- That frame is an element around each section, so finding 23 breaks inside it. `FeedEditBlock` gets `display: contents` only if selecting and dragging still work; otherwise the circus's `section + section` rules are checked one by one in edit mode, and what differs is written in the report.
- Typing in place, for guests' eyes unchanged: every heading, the invitation's text, names, labels, every text of the design's own that isn't inside an app's part. What is typed is stored by Task 5's rule.
- The pencil's sheet edits the rest as today: dates, places, photos, IBAN, reply date. For a section the design draws, groups that only pick a layout or a background are left out.
- Everything is visible and still: no curtain, nothing waits to appear, letters whole, the box open, the game at its start.
- Small pictures of a section in Add section show the app's drawing in the design's colours for now.

- [x] Failing tests: type in a heading, save, read again as a guest; empty it and it is gone for the guest and has its hint for the host; undo; hide and show a section; move it; add and delete the game; the sheet's groups.
- [x] Build it. Try it in a browser at 390 and 1440 px, in Chromium and WebKit. All checks. Commit.

### Task 8: the whole path on this computer

By the skill `checking-signed-in-ui-locally`, with a throwaway database, **never the real storage**: `.env` of guestwall-be is not read. A small S3 server in node (scratchpad) keeps the files in a folder: PUT, GET, HEAD, COPY, DELETE and presigned addresses.

- [x] The circus zipped as the designer would send it.
- [x] Admin: upload, report, save, preview at both widths, publish. Then a second version with one picture changed: only that picture is sent. Go back.
- [x] Host (a baptism with every section on): pick the circus in the Theme sheet, type in three texts, hide one section, move one, change a photo, Save, reload.
- [x] Guest, member and signed out, 390 px in Chromium and WebKit: the curtain once, every section with the event's own data, reply, wish, game, English.
- [x] Back to a painted theme: nothing the host wrote is lost.
- [x] A painted theme and the plain feed of another event look and save as before.
- [x] Record each as pass or fail with a picture, in `docs/superpowers/plans/2026-12-28-invitation-designs-first-version.md`.

**Recorded on 28 December 2026** (app `fda02bfa`, server `47ffd804`, a throwaway database and a small file store on this computer; the app ran as a development server).

| # | What was tried | Where | Result |
|---|---|---|---|
| 1 | A file that isn't a zip, and a design with faults: refused, with the faults listed | Chromium 1440 | pass |
| 2 | The circus as a Windows zip with a folder in it: no problems found, saved, previewed at both widths, published. Hosts can't pick it before publishing, and can after | Chromium 1440 and 390 | pass |
| 3 | A second version with one picture changed sends one picture; going back and forth between versions | Chromium 1440 | pass |
| 4 | A fourth version while an event uses the design: the question says «Θα τη δει 1 εκδήλωση», the guest gets the new heading and picture, the host's own heading and texts stay | Chromium 1440 and 390 | pass |
| 5 | Host picks the circus in the Theme sheet, saves, reloads. The game's section is added | Chromium 390 | pass |
| 6 | Host types in three texts, hides the countdown, moves the gift, replaces a photo, saves, reloads; a guest sees all of it | Chromium 390 | pass |
| 7 | Member: the curtain once, all 12 sections with the event's own data, no picture missing | Chromium 390 Greek, WebKit 390 English | pass |
| 8 | Member: the game to its end, a wish, the gift's account, a reply that is still there after a reload | WebKit 390 | pass |
| 9 | Signed out, from the Join link: the curtain once, every section, no picture missing | Chromium and WebKit 390 | pass |
| 10 | Signed out: a reply without an account is stored | WebKit 390 | pass |
| 11 | Circus, painted theme, circus, saved each time: the host's words and photos show on both, and the saved sections come back identical | Chromium 390 | pass |
| 12 | A painted theme and a plain feed on another event, compared with the code this branch started from (`c1701fc6`): 30 of 32 recordings identical (pictures at 390 and 1440, edit mode, what is sent on Save). The other two are the Theme sheet, which now lists «Το τσίρκο» | Chromium 390 and 1440 | pass |
| 13 | A guest without a role: only the curtain at first, the questions after it | Chromium 390 | failed at first, fixed in `fda02bfa`, pass |

Found on the way: the tip about the two views, the role question and the vendor prompt opened behind the curtain (fixed in `fda02bfa`), and the publish question said «έκδοση 0» while it closed (fixed in `e6cb1f1b`). The tip and the role question still open on top of each other once the curtain has gone. Painted themes do the same today, so it is not part of this work.

Playwright's WebKit is not Safari: real iPhones were tried by the owner on the trial page, not on this path.

### Task 9: the server's own checks of a pack (guestwall-be, KAN-365)

The browser's compiler refuses all of these. The server must too, or a pack sent straight to it could reach the rest of the app (findings 18 and 27). A port of the refinements in `lib/designs/format.ts` and `gridLines.ts` to `InvitationDesignPackRules.java`.

- [x] One shared list of cases, `lib/designs/__fixtures__/packCases.json`, `design-pack-cases.json` on the server (`{ name, change, ok }`), read by a vitest test and copied to the server's test resources, so both sides give the same answer: selector outside the design, selector that starts with `>`; an address, `<`, `{`, `;`, `@`, a backslash, an open quote or bracket, `/*` and `!important` in a value; a style name that isn't one; `position: fixed`; a grid of 121 lines, written plainly, as a sum and through a variable; variables that grow too long; a list in a list; a game in a game; 2,001 elements; 101 levels; something inside a `<br>`; a part's rule that hides it.
- [x] Failing tests, build it, `./gradlew test`. Commit.

### Task 10: a review of everything, and the state for the owner

- [x] One review of each repository's whole change, by a helper that didn't write it. Every finding is fixed or answered.

**The review, 28 December 2026** (three helpers, one after the other: the server, reading and admin, hosts and guests). 20 findings, none refuted when checked again.

| Part | Findings | Fixed in |
|---|---|---|
| Server | 6. The ones that mattered: a design could name a font the app doesn't have, and the card's picture changed at upload, before publishing | `83239772`, `c1ddcb8b` |
| Reading a file and admin | 8. Among them: a second zip after a failed upload went into the first one's design, a rule could name the app's own classes, a file without a cover or a reply section was accepted, a file in an old encoding was read as garbage | `3a53fb86` |
| Hosts and guests | 6, listed below | `0cb32b3a` |

The six for hosts and guests: picking a design dropped a host's own picture that stood beside a theme's frame; a framed photo for members only became public; the role question could open before the curtain when the page was reached from inside the app; after a design that broke, the next one picked wasn't drawn; a signed-out guest wasn't always taken to the thanks; edit mode of every painted theme loaded the design's code.

One finding was answered and not changed: the masks' route also serves pictures of a version that isn't published yet. The admin preview needs it, and an id can't be guessed.

The fixes were then read by a fourth helper, which found two more things, both fixed. If a design's code couldn't be downloaded while a host was editing (no connection), the error page replaced the editor and unsaved changes were lost: now the app's own look stands in and the host goes on. And an admin whose uploads failed for two designs in a row got a second copy of the first one when picking its file again.

Noted and left: a NUL character in a pack gets a misleading 409 (nothing is stored); nothing stops an admin from archiving a library font that a live design uses (it is still drawn).
- [x] Final checks on the final commits of both. The local path of Task 8 once more.

**On a finished build of `2e8cb9bd`**, server `c1ddcb8b`, 390 px unless it says otherwise. Every row passed.

| What | Where |
|---|---|
| Admin: three files with faults refused, a good one saved and published, the versions' table | Chromium 1440 |
| Host: three texts, one section hidden, one moved, saved, read again. The pictures in Add section | Chromium, and WebKit for the pictures |
| Member: the curtain once, every section, no picture missing | Chromium in Greek, WebKit in English |
| Member: the game, a wish, the gift, a reply that is there after a reload | WebKit |
| A guest without a role: only the curtain at first. A host gets none | Chromium |
| The page reached from inside the app with the layout six seconds late: nothing opens before the curtain | Chromium and WebKit |
| Signed out: after sending a reply the thanks are on the screen, with the focus | Chromium and WebKit |
| Edit mode of a painted theme loads no design code. Picking the circus, and starting to edit it, never leave the page empty | Chromium and WebKit |
| The design's code can't be fetched when it is picked: the editor stays, undo works | Chromium |

Automated: the app's 12,507 tests, the type check and the linter on `2e8cb9bd`; the server's 7,970 tests on `c1ddcb8b`.

A finished build marks its sign-in cookies as secure. WebKit keeps none of them from a plain `http` address, so there a Chromium signed in and handed its cookies over. On https it makes no difference.
- [x] The overview's parts 3a to 7 say what is built and what is left. The owner gets a way to try it on this computer, and the list of what is left out.
