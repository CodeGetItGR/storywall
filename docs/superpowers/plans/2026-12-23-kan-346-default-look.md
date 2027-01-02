# KAN-346 Default look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (inline, no subagents). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new invitation without a theme draws a painted view in an arch, its event's colours and a painted picture for each place.

**Architecture:** `lib/defaultLook.ts` turns an event type into a look: an ordinary `ThemeDesign` plus its view and page tint. `useFeedTop` decides whether it applies and builds the invitation's context from it with piece A's `themeLook`, leaving `pageCtx` (Social Feed) alone. The view carries the look to three places: the block shells, the cover (the arch) and the page (the tint behind the top).

**Tech Stack:** Next.js App Router, React 19, Tailwind 4, next-intl, vitest, Storybook.

**Spec:** [2026-12-23-kan-346-default-look-design.md](../specs/2026-12-23-kan-346-default-look-design.md)

---

## Decisions made while planning

- **The tint behind the top is the page's, not the cover's.** It has to sit behind the Invitation | Social Feed switch and the notices above the cover. `lib/feedPageTheme.ts` already carries page colours from the feed and from edit mode to `EventThemeSurface`, so it gets a `wash`. It is published only while the Invitation is on screen, so the Social Feed never has it.
- **The bands run the full width of the page on a computer**, as in the approved mock-up, with `border-image ... fill`, which paints outside the box without making the page scroll sideways.
- **Edit mode follows the theme being tried on:** `FeedTopEditing` gets `wallTheme`, so picking one of the app's themes removes the look at once and dropping it brings the look back.
- **`view.look` keeps its meaning** (the saved layout needs the invitation root). `drawsLook(view, mode)` adds "or the default look, in the Invitation".
- **Place pictures are 400 px**, twice the drawn size, not 600: they stay near 60 KB.

## Files

| File | Change |
|---|---|
| `public/default-look/*.webp` | New: 7 views, 10 places |
| `lib/defaultLook.ts` (+ test) | New: event type to look, when it applies, picture addresses |
| `messages/{el,en}.json` | `InvitationRenderer.defaultLookAlt.*`, approved wording |
| `hooks/useFeedTop.ts` (+ test) | Applies the look; `view.defaultLook` |
| `lib/feedLayout.ts` | `drawsLook` lives beside `usesInvitationLook` |
| `components/feed/layout/FeedTop.tsx`, `FeedLookTop.tsx`, `FeedBlockShell.tsx`, `feedLayout.css` | Shells every block, bare cover, wide bands |
| `hooks/useDefaultLookContext.ts` | New: hands the look to the cover |
| `components/feed/layout/DefaultLookCover.tsx` (+ test) | New: the arch |
| `components/feed/layout/FeedCoverBlock.tsx` (+ test) | Draws the arch in the banner's place |
| `lib/feedPageTheme.ts`, `hooks/useFeedPageTheme.ts`, `components/event/EventThemeScope.tsx` (+ tests) | The page's tint |
| `FeedPageContent.tsx`, `usePublicFeedView.ts`, `FeedEditTop.tsx` | Pass it on |
| `lib/feedStarterSections.ts` (+ test) | A new event's date starts as `editorial` (agreed with piece A's session) |
| `.storybook/readyInvitation.tsx`, `components/feed/layout/DefaultLook.stories.tsx` | Stories |

## Tasks

### Task 1: Pictures and `lib/defaultLook.ts`
- [ ] Test: every event type has a look; an unknown type gets `evening`; every file exists and is within its size; every text reads at 4.5 on white, its band and its tint; `themeDesignSchema` accepts each design; every look has its alt text in both languages; `defaultLookFor` is null for an older event, a theme, a wall theme, a page colour, and no Save my date.
- [ ] Run it: fails, no module. Write the module and messages. Run: passes. Commit.

### Task 2: `useFeedTop`
- [ ] Test: a new event without a theme gets `defaultLook`, a `ctx` with the look's colours, title font and places' art, the cover on white and the next section on the band; `pageCtx` equal to the one without the look; null for each case that keeps today's page; edit mode with a held wall theme drops it.
- [ ] Run: fails. Implement. Run: passes. Commit.

### Task 3: Shells, arch, cover
- [ ] Test `DefaultLookCover`: the view with its alt text; a photo in its place with the title as alt; the host's button only when given; the title as a heading.
- [ ] Test `FeedCoverBlock`: arch with the look; graduates keep the top; `addGraduate` draws its button in the arch.
- [ ] Test `FeedTop`: with only the feed's own blocks, the Invitation is shelled and the Social Feed is today's markup.
- [ ] Run: fail. Implement. Run: pass. Commit.

### Task 4: The page's tint
- [ ] Test: `feedPageTheme` carries the wash only without a colour or backdrop; the surface draws it; the Social Feed publishes nothing.
- [ ] Run: fail. Implement in the surface, the feed, the join link and edit mode. Run: pass. Commit.

### Task 5: The date
- [ ] Test: a new event's date is `editorial`, an older one's `original`, and a theme's own layout wins. Implement. Commit.

### Task 6: Stories
- [ ] Seven looks as the host; one with a photo and one as a guest; one in edit mode; Social Feed. Look at each at 390 and 1280. Commit.

### Task 7: Checks
- [ ] A new event on a local stack at 390 and 1280: host, guest, signed out, edit mode with a theme tried on and dropped, Social Feed.
- [ ] `tsc --noEmit`, `eslint .`, `vitest run` (in shards), `next build --webpack`. SEO: invitations are `noindex`; no route changes.
