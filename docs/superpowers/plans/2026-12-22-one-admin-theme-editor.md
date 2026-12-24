# One admin theme editor: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, inline in one session (the project allows no parallel subagents). Steps use checkbox (`- [ ]`) syntax.

**Goal:** An admin creates, designs, saves and publishes a Save my date theme on the real feed, and a host who picks it gets what was saved.

**Architecture:** The feed page (`/admin/save-my-date/themes/{id}/feed`) keeps the hosts' edit mode and gains a design panel. Sections, design, share image and card live in edit mode's one store, so they share one undo and one Save. Save is one `PUT /api/admin/invitation-themes/{id}` that may carry `feedDocument`. The one-page document stays stored as the fallback look.

**Tech stack:** Next.js App Router, TanStack Query, zustand + immer, next-intl, Tailwind 4, vitest, Storybook + msw; Spring Boot.

**Spec:** [2026-12-22-one-admin-theme-editor-design.md](../specs/2026-12-22-one-admin-theme-editor-design.md)

## Rules for every task

- Test first: write it, see it fail, write the code, see it pass, commit by file name. Never `git add -A`.
- Only the approved words. Everything else reuses an existing key.
- A JSX comment above every section of a component. No plain logic in components.
- Hosts' edit mode tests must pass unchanged.
- Backend commands run in `C:/Users/User/IdeaProjects/esm-theme-editor`; frontend in this worktree.

## Decisions the code depends on

1. **A feed version is sent only when its sections changed.** Saving colours on a theme with no feed version leaves it without one, so hosts keep today's section looks exactly.
2. **Kept from the old editor**, because hosts' looks use them, all with their existing labels: a section's background effect and transition (section settings), the size of the main illustration and ceremony icon (Images), which frame the cover shows and its effect (Images).
3. **Removed items are worked out, not tracked:** ids in the stored design that the new design lacks are taken out of the stored one-page document at save.
4. **Files deleted after a save:** those the stored design, share image or card used, plus this visit's panel uploads, minus everything the saved theme still names. Section photos are left alone.

## Files

| File | Job |
| --- | --- |
| Backend `InvitationThemeRequestDto`, `InvitationThemeAdminService`, `InvitationThemeAdminDto` | optional `feedDocument` on PUT; `pageTone` in the answer |
| `lib/themeFeedSections.ts` (new) | `themeFeedStart(eventType)`: the feed with every section and sample content |
| `lib/themeFeed.ts` (piece E's; one optional argument) | `readThemeFeed(dto, start?)` |
| `lib/themeEditorSave.ts` (new) | card in the store, save request, cleaned one-page document, files to delete |
| `lib/feedEditSource.ts`, `hooks/useFeedEditSession.ts` | carry the theme's design, share image and card |
| `hooks/useThemeFeedEditSource.ts` | one-request save, public theme seeded before mount |
| `hooks/useFeedBlockSheet.ts` | admin groups in theme scope |
| `components/feed/edit/FeedEditTop.tsx`, `FeedEditSheetFrame.tsx` | a slot for the panel, room beside it |
| `components/admin/saveMyDate/themes/design/*` (new) | panel, tabs, phone sheet |
| `components/admin/saveMyDate/themes/ThemeFeedPreview.tsx` (new) | the feed as a guest sees it |
| `lib/invitation/themeCatalogue.ts` | `HOST_THEME_EVENT_TYPES`, `hasHostThemes` |

---

### Task 1: Baseline of the nine themes (before any code change)

**Files:** Create `lib/themeFeedBaseline.test.ts`, `lib/__fixtures__/stagingThemes/*.json`.

- [ ] Copy the nine saved theme answers from the scratchpad's `themes/`, keeping only `slug, name, eventType, design, document, feedDocument` and asset ids (URLs become `https://cdn.test/{id}.webp`; the presigned URLs must not be committed).
- [ ] Write the test: for each theme, `planFeedThemeSwitch(host, target, new Set())` for two hosts (every section with default data; the same with samples) matches a stored snapshot.
- [ ] Run `npx vitest run lib/themeFeedBaseline.test.ts -u` once on the unchanged code, look at one snapshot, commit. It is never updated again in this work.

### Task 2: Backend

**Files:** Modify the three classes above; test `InvitationThemeAdminControllerTest`.

- [ ] Tests, each seen failing: PUT with `feedDocument` stores it with one revision step; without it keeps the stored one; an invalid one answers 400 and saves nothing, the design included; a stale revision answers 5201 and saves nothing; a frame section with a design that has no frames answers 400; the admin answer has `pageTone` once measured.
- [ ] `InvitationThemeRequestDto`: `private Map<String, Object> feedDocument;`
- [ ] `InvitationThemeAdminService`: move the checks of `updateFeedDocument` into

```java
private void setFeedDocument(InvitationTheme theme, Map<String, Object> feedDocument, Set<String> assetIds)
```

  which reads the theme's current design and document, throws `BadRequestException`, then stores. `update` calls it after `apply` when `dto.getFeedDocument() != null`; `updateFeedDocument` calls it too.
- [ ] `toDto`: `dto.setPageTone(InvitationThemePageTone.of(theme, assets))`.
- [ ] `./gradlew test --tests "*InvitationTheme*"`, then the whole suite. Commit.

### Task 3: Every section with samples

**Files:** Create `lib/themeFeedSections.ts` + test; modify `lib/themeFeed.ts` + test.

```ts
// The feed an admin's theme without a feed version opens on: every section of its event type, filled with samples.
export function themeFeedStart(eventType: string): InvitationDocument;
```

- [ ] Tests: each of the six host event types has every type of `feedAddList` except Photo and Blank; no `mediaId` or theme `assetId` anywhere in it; ids are stable between calls; design keys (`layout`, `shape`, `displayStyle`, …) are a new section's, not the sample's; Graduation's cover has the sample graduates without photos.
- [ ] Build with `everySection(themeFeedEvent(eventType, ''), NO_COPY)`, then lay the sample's text data over each section, with pictures and design keys left out.
- [ ] `readThemeFeed(dto, start = defaultFeedLayout())` passes `start` to `planFeedThemeSwitch`.
- [ ] Test: for all nine themes, a host on `everySection` gets the same from the theme with no feed version as from one saved exactly as it opened. Commit.

### Task 4: What Save sends

**Files:** Create `lib/themeEditorSave.ts` + test; modify `lib/invitation/themeAssets.ts`, `lib/adminInvitationThemes.ts`.

```ts
export type ThemeCard = { color: string | null; imageId: string | null };
export type ThemeEditorContent = { design: ThemeDesign; share: ThemeShare; card: ThemeCard };
export function themeEditorContent(dto: AdminInvitationThemeDto, design: ThemeDesign): ThemeEditorContent;
export function heldCard(held: EditorHeld, stored: ThemeCard): ThemeCard;
export function holdCard(patch: Partial<ThemeCard>, stored: ThemeCard): (held: Draft<Record<string, unknown>>) => void;
export function themeEditorRequest(
    dto: AdminInvitationThemeDto,
    content: ThemeEditorContent,
    feedDocument: InvitationDocument | null, // null: its sections didn't change
    revision: number,
): AdminInvitationThemeRequestDto;
export function unusedThemeFiles(before: AdminInvitationThemeDto, saved: AdminInvitationThemeDto, uploads: Iterable<string>): string[];
```

- [ ] Tests: nothing changed gives the drawer's own request, with no `feedDocument` key; sections changed adds it; name, status, slug and product photos stay; a removed element, frame and transition leaves the one-page document and nothing else in it changes; an untouched one-page document is sent back byte for byte; `unusedThemeFiles` keeps anything named by the design, either document, share, card or product photos.
- [ ] Export `removeThemeItemUses` from `themeAssets.ts`; add `feedDocument?` and `pageTone?` to the DTO types; `adminThemePublicDto` passes `pageTone`. Commit.
- [ ] Frames follow the cover: `addFrame` and `removeThemeItem` in the store also call `keepCoverFrame(theme, document)`, so the cover shows the theme's main frame as a host's does. Test both ways. Commit.

### Task 5: One store, one Save

**Files:** Modify `lib/feedEditSource.ts`, `hooks/useFeedEditSession.ts`, `hooks/useThemeFeedEditSource.ts`; tests beside each.

`FeedEditSource` gains `content?: ThemeEditorContent`, and `save(request, content?, sectionsChanged?)`.

- [ ] Session tests with a source: a colour edit makes it dirty and changes `session.theme`; undo crosses a section edit and a colour edit; Save calls `source.save` once with both; a stale error opens the conflict; without `content` nothing changes for hosts.
- [ ] Pass `content.design` and `content.share` to `useInvitationEditorStore`; keep `content` in `base`; `theme: store theme ?? themes.theme`; `pageTone` null once the content background differs from the opened one.
- [ ] Source tests: Save sends one PUT to `/themes/{id}`; no request goes to `/api/invitation-themes/{slug}`; unused files are deleted after the save, not before. Commit.

### Task 6: Admin settings of a section

**Files:** Modify `hooks/useFeedBlockSheet.ts`, `FeedEditTop.tsx`; tests.

- [ ] `FeedSheetOptions.admin?: boolean`, true in theme scope: `settingsGroups(section, 'admin', theme)` and `scope.isAdmin`. Tests: effect and, with transitions in the theme, transition show for an admin; never for a host. Commit.

### Task 7: The panel

**Files:** Create in `components/admin/saveMyDate/themes/design/`: `ThemeDesignPanel.tsx`, `ThemeDesignTabs.tsx`, `ThemeCardTab.tsx`, `ThemeArtSizeRow.tsx`, `ThemeCoverFrameFields.tsx`, `ThemeDesignSheet.tsx`, and `hooks/useThemeDesign.ts`; modify `ThemeFeedEditor.tsx`, `FeedEditTop.tsx`, `FeedEditSheetFrame.tsx`; words in `messages/{el,en}.json` under `AdminPage.invitationThemes.design`.

`FeedEditTop` gains `aside?: (edit: { session: FeedEditSession; remember; media; previewing: boolean; fonts }) => ReactNode` and `rowAction?: ReactNode`.

- [ ] Component tests: each tab changes the feed; the card image uploads and saves; undo crosses tabs; Preview hides the panel; under 1024 px the "Design" button opens it as a sheet.
- [ ] Load the design skill first; slate tokens, 340 px, labels as in the spec; section settings open beside the panel, not under it.
- [ ] Stories: editor on a computer and a phone, each tab, Graduation. Commit.

### Task 8: Preview, list, drawer, redirect

- [ ] `InvitationThemePreviewOverlay` draws `readThemeFeed(dto, themeFeedStart(type))` through `ThemePreviewInvitation` in `ThemeFeedSurface`. Its tests and story follow.
- [ ] Row and drawer: one "Edit design" link to `routes.saveMyDateAdmin.themeFeed`. `/editor/page.tsx` becomes a redirect there. Commit.

### Task 9: Event types

- [ ] `INVITATION_THEME_EVENT_TYPES` gains `GRADUATION` (+ `storyEventTypes`).
- [ ] `HOST_THEME_EVENT_TYPES` and `hasHostThemes(eventType)`; used by `useFeedEditThemeGrid`, `ThemeSection`, the manage page's prefetch. Tests: the six types ask for themes, Social event doesn't; the public pages still ask for two. Commit.

### Task 10: Remove the old editor

- [ ] Delete `ThemeEditor*`, `useThemeEditor`, `useThemeAutosave`, `useAdminThemeEditorSource`'s first export, and anything only they used, after a search for each name. Keep what the paused hosts' editor uses.
- [ ] Remove words with no reader left. `tsc`, `eslint`, tests. Commit.

### Task 11: Check it all

- [ ] vitest, `tsc --noEmit`, `eslint .`, `next build`, all touched stories; backend suite.
- [ ] Local run, computer and phone: a wedding theme and a Graduation theme from creation to a host's saved feed; an existing theme before and after; pictures side by side.
- [ ] SEO guidelines for the changed admin route. Pictures to the owner, then ask about the PRs, backend first.

## Spec coverage

Problems 1 (tasks 5, 7, 10), 2 (E's branch), 3 (3), 4 (8), 5 and 6 (9), 7 (7), 8 (4), 9 (5), 10 (piece A). Saving (2, 4, 5). Existing themes (1, 3). Testing (all, 11).
