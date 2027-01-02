# KAN-347 Invitation Openings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The first time a guest opens an invitation it arrives closed, in an envelope, behind doors, under a bow or behind frosted glass, and a tap opens it. The host picks which one, or none.

**Architecture:** One small component per opening, listed in a registry and loaded only when an event has it. A hook decides whether it plays on this visit, and one full-screen layer owns the tap, Skip, focus and the end. The openings know nothing about guests, storage or the page, so a new design is one component, one id and one name.

**Tech Stack:** Next.js 16 (React 19, React Compiler), TypeScript, Tailwind 4, Web Animations API, Base UI dialog, next-intl, zod, vitest + Testing Library, Storybook 10.

**Spec:** [2026-12-25-invitation-openings-design.md](../specs/2026-12-25-invitation-openings-design.md). Epic KAN-347.

**Order:** [KAN-348 backend field](2026-12-25-kan-348-opening-field-backend.md) first, then the three PRs here, one after the other: KAN-349 (Tasks 1–11), KAN-350 (12–16), KAN-351 (17–22). All four are released together, so no host gets an opening they can't turn off.

**Rules for whoever runs this plan:**
- The wording is approved exactly as written here. Change no other text, in any language.
- A diff block is applied as it is. If `staging` has moved and it doesn't fit, make the same edit by hand.
- Stage files by name. `next dev` adds a block to `AGENTS.md`: revert it before committing.
- Never skip the commit hooks. Push only after the owner says so.

**About the code:** it was written and checked before this plan, on a local branch from `staging` `0d0da575`, and copied in from there. The plan was then replayed task by task. Not checked yet: a signed-in page, and real phones.

## Decisions made while planning

- **Glass:** the clear circle is a 96-corner hole in a `clip-path` polygon. A `circle()` can only show a round area, not cut one out.
- **Ink on the page:** the bow's title takes its colour from how light the theme's picture was measured to be, so it reads on dark themes too.
- **Remembering:** `localStorage` key `storywall.openingSeen.<eventId>`, with the event's real id on both pages.
- **Stories midway:** the visual check runs animations to their end, so those stories hold one moment as plain styles.
- **Preview** is hidden when "No opening" is picked: there is nothing to play.
- **The picker's pictures** are the real openings, closed and scaled down, so a new design needs no picture of its own.

## Files

**KAN-349**

| Task | Files |
|---|---|
| 2. The layout can save an opening | `lib/invitation/document.ts` (change), `lib/invitation/themeSwitch.ts` (change), `hooks/useFeedTop.ts` (change) |
| 3. Which opening an event has, and when it shows | `lib/openings/openings.ts`, `lib/openings/openingRules.ts`, `lib/openings/seenStore.ts` |
| 4. Colours, fonts and pictures | `lib/openings/openingLook.ts` |
| 5. What an opening writes | `lib/openings/openingNames.ts`, `lib/openings/opening.ts`, `lib/openings/titleSize.ts`, `lib/openings/openingWords.ts` |
| 6. How an opening moves | `lib/openings/__fixtures__/animations.ts`, `lib/openings/timeline.ts`, `lib/openings/envelope.ts` |
| 7. The envelope, drawn | `messages/en.json` (change), `messages/el.json` (change), `hooks/useWindowSize.ts`, `hooks/useOpeningTimeline.ts`, `components/openings/openings.css`, `components/openings/parts/Mark.tsx`, `components/openings/parts/WaxSeal.tsx`, `components/openings/parts/OpeningTitle.tsx`, `components/openings/parts/OpeningHint.tsx`, `components/openings/parts/InvitationCopy.tsx`, `components/openings/parts/EnvelopeParts.tsx`, `components/openings/EnvelopeOpening.tsx`, `components/openings/__fixtures__/OpeningStage.tsx` |
| 8. Deciding, loading and playing it | `lib/openings/loadPicture.ts`, `lib/openings/registry.ts`, `hooks/useReadyOpening.ts`, `hooks/usePostModal.ts` (change), `hooks/useInvitationOpening.ts` |
| 9. The full-screen layer | `lib/scrollContainer.ts` (change), `hooks/useOpeningOverlay.ts`, `components/openings/OpeningOverlay.tsx` |
| 10. On both guest pages | `components/openings/InvitationOpening.tsx`, `components/openings/OpeningAgainButton.tsx`, `hooks/usePublicFeedView.ts` (change), `…/feed/FeedPageContent.tsx` (change), `components/publicFeed/PublicFeedContent.tsx` (change) |

**KAN-350**

| Task | Files |
|---|---|
| 13. Colours for text on the page and on glass | `lib/openings/openingLook.ts` (change) |
| 14. How they move | `lib/openings/doors.ts`, `lib/openings/bow.ts`, `lib/openings/glass.ts` |
| 15. The three, drawn | `lib/openings/openings.ts` (change), `messages/en.json` (change), `messages/el.json` (change), `components/openings/openings.css` (change), `components/openings/parts/Bow.tsx`, `components/openings/DoorsOpening.tsx`, `components/openings/BowOpening.tsx`, `components/openings/GlassOpening.tsx`, `lib/openings/registry.ts` (change) |

**KAN-351**

| Task | Files |
|---|---|
| 18. Holding a choice | `lib/openings/openings.ts` (change), `lib/feedEditTheme.ts` (change) |
| 19. The picker | `messages/en.json` (change), `messages/el.json` (change), `hooks/useRadioGroupKeys.ts` (change), `hooks/useOpeningComponents.ts`, `components/feed/edit/FeedOpeningCard.tsx`, `components/feed/edit/FeedOpeningPicker.tsx`, `components/openings/__fixtures__/OpeningStage.tsx` (change) |
| 20. Preview | `lib/scrollContainer.ts` (change), `hooks/useFeedOpeningPreview.ts`, `hooks/useFeedOpening.ts`, `hooks/useOpeningOverlay.ts` (change), `components/openings/OpeningOverlay.tsx` (change) |
| 21. In the Theme sheet | `components/feed/edit/FeedThemeSheet.tsx` (change), `components/feed/edit/FeedEditThemeSheet.tsx` (change), `components/feed/edit/FeedEditTop.tsx` (change) |

Each opening, layer and picker also has stories, and every module with logic a test next to it.

---

## KAN-349: the envelope, for guests

### Task 1: Branch

KAN-348 (the backend field) must be merged into guestwall-be's `staging` and running there. Check with the owner if unsure.

- [ ] **Step 1: Use this worktree, with the ticket in its branch name**

The spec and both plans are on this branch, so they land with the first PR.

```bash
cd /c/Users/User/WebstormProjects/storywall/.claude/worktrees/invitation-openings
git fetch origin
node .claude/skills/starting-work-in-a-worktree/scripts/setup-worktree.mjs --name kan-349-opening-envelope
```

Expected: the branch is now `claude/kan-349-opening-envelope`. If the script says it is behind `staging`, run `git merge --no-edit origin/staging`: the branch has only documents of its own.

- [ ] **Step 2: Check the starting point is clean**

Run: `npx tsc --noEmit` and `npx vitest run lib/invitation lib/feedThemes.test.ts`
Expected: no errors, all pass.

### Task 2: The layout can save an opening

The saved layout (`overrides`) gains `opening`: an opening's id or `none`. Both theme switches rebuild `overrides`, so they carry it over. `FeedTopView` hands it to the pages.

**Files:**
- Test: `lib/invitation/document.test.ts`
- Test: `lib/invitation/themeSwitch.test.ts`
- Test: `lib/feedThemes.test.ts`
- Modify: `lib/invitation/document.ts`
- Modify: `lib/invitation/themeSwitch.ts`
- Modify: `hooks/useFeedTop.ts`
- Modify: `components/feed/layout/FeedThemeFrame.stories.tsx`
- Modify: `components/feed/layout/FeedThemedPage.stories.tsx`
- Modify: `components/feed/layout/FeedTop.stories.tsx`

- [ ] **Step 1: Write the failing tests**

Change `lib/invitation/document.test.ts`:

```diff
--- a/lib/invitation/document.test.ts
+++ b/lib/invitation/document.test.ts
@@ -126,6 +126,20 @@ describe('invitation document format', () => {
     });
 });
 
+describe('the opening (KAN-349)', () => {
+    const withOpening = (opening: unknown) => ({ ...SAMPLE_DOCUMENT, overrides: { ...SAMPLE_DOCUMENT.overrides, opening } });
+
+    it('takes an id, also one this version does not know', () => {
+        for (const opening of ['envelope', 'none', 'scratch-card']) {
+            expect(invitationDocumentSchema.parse(withOpening(opening)).overrides.opening).toBe(opening);
+        }
+    });
+
+    it('refuses anything that is not an id', () => {
+        for (const bad of ['', 3, null, 'a b']) expect(invitationDocumentSchema.safeParse(withOpening(bad)).success).toBe(false);
+    });
+});
+
 describe('the feed background colour', () => {
     const withBackground = (backgroundColor: string) => ({
         ...SAMPLE_DOCUMENT,
```

Change `lib/invitation/themeSwitch.test.ts`:

```diff
--- a/lib/invitation/themeSwitch.test.ts
+++ b/lib/invitation/themeSwitch.test.ts
@@ -210,6 +210,11 @@ describe('planThemeSwitch', () => {
         expect(planThemeSwitch(doc([SAMPLE_SECTIONS.footer]), NEW_TEMPLATE, OLD_IMAGES).resetsTextLook).toBe(false);
     });
 
+    it("keeps the host's opening, which is not part of a theme's look", () => {
+        const host = doc([SAMPLE_SECTIONS.footer], 'theme-1', { textColor: '#ff0000', opening: 'none' });
+        expect(planThemeSwitch(host, NEW_TEMPLATE, OLD_IMAGES).document.overrides).toEqual({ opening: 'none' });
+    });
+
     it('pairs sections that may repeat in order, and gives extra ones the last look', () => {
         const host = doc([SAMPLE_SECTIONS.photo, { ...SAMPLE_SECTIONS.photo, id: 's-photo-2' }, SAMPLE_SECTIONS.footer]);
 
```

Change `lib/feedThemes.test.ts`:

```diff
--- a/lib/feedThemes.test.ts
+++ b/lib/feedThemes.test.ts
@@ -293,6 +293,12 @@ describe('planFeedThemeSwitch with a feed version (KAN-280)', () => {
         expect(byType(next, 'contact')).toMatchObject({ visible: true, style: FEED_BLOCK_FALLBACK_STYLE });
     });
 
+    it("keeps the host's opening, with a feed version or without one (KAN-349)", () => {
+        const current = { ...defaultFeedLayout(), overrides: { opening: 'none' } };
+        expect(planFeedThemeSwitch(current, withFeed(), new Set()).overrides).toEqual({ backgroundColor: '#101820', opening: 'none' });
+        expect(planFeedThemeSwitch(current, target([]), new Set()).overrides.opening).toBe('none');
+    });
+
     it("carries the feed version's background colour", () => {
         const next = planFeedThemeSwitch(defaultFeedLayout(), withFeed(), new Set());
         expect(next.overrides.backgroundColor).toBe('#101820');
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/invitation/document.test.ts lib/invitation/themeSwitch.test.ts lib/feedThemes.test.ts`
Expected: FAIL, one test in each file: `overrides` refuses `opening`, and a theme switch loses it.

- [ ] **Step 3: Write the code**

Change `lib/invitation/document.ts`:

```diff
--- a/lib/invitation/document.ts
+++ b/lib/invitation/document.ts
@@ -23,6 +23,9 @@ export const invitationDocumentSchema = z
                     .string()
                     .regex(/^#[0-9a-fA-F]{6}$/)
                     .optional(),
+                // The opening guests see first (lib/openings), or 'none' (KAN-347). Never refuse one this version doesn't
+                // know: a newer version of the app may have saved it.
+                opening: idSchema.optional(),
             })
             .strict(),
         sections: z.array(sectionSchema).max(MAX_SECTIONS),
```

Change `lib/invitation/themeSwitch.ts`:

```diff
--- a/lib/invitation/themeSwitch.ts
+++ b/lib/invitation/themeSwitch.ts
@@ -77,8 +77,10 @@ export function planThemeSwitch(current: InvitationDocument, target: ThemeSwitch
         return restyleSection(section, counterpart, images, target.theme, elementIds);
     });
 
-    const document = invitationDocumentSchema.parse({ ...current, themeId: target.document.themeId, overrides: {}, sections });
     const { overrides } = current;
+    // The opening is the host's own choice, not part of a theme's look.
+    const kept = overrides.opening === undefined ? {} : { opening: overrides.opening };
+    const document = invitationDocumentSchema.parse({ ...current, themeId: target.document.themeId, overrides: kept, sections });
     return { document, hidden, restored, resetsTextLook: overrides.textColor !== undefined || overrides.typographyPresetId !== undefined };
 }
 
```

Change `hooks/useFeedTop.ts`:

```diff
--- a/hooks/useFeedTop.ts
+++ b/hooks/useFeedTop.ts
@@ -60,6 +60,8 @@ export type FeedTopView = {
     rsvpMoves: boolean;
     // The feed's own background colour (overrides.backgroundColor), as picked; null without one.
     pageBackground: string | null;
+    // The host's opening (overrides.opening): an opening's id or 'none'; null while the host hasn't chosen.
+    opening: string | null;
     // A Save my date theme's background, drawn behind the whole page (null on the wall theme, or under the
     // host's own background colour).
     backdrop: FeedPageBackdrop | null;
@@ -209,6 +211,7 @@ export function useFeedTop(event: EventDetailResponseDto, editing?: FeedTopEditi
         drawsMiddle: frame.middle.length > 0,
         rsvpMoves,
         pageBackground: document.overrides.backgroundColor ?? null,
+        opening: document.overrides.opening ?? null,
         backdrop,
         defaultLook,
     };
```

Change `components/feed/layout/FeedThemeFrame.stories.tsx`:

```diff
--- a/components/feed/layout/FeedThemeFrame.stories.tsx
+++ b/components/feed/layout/FeedThemeFrame.stories.tsx
@@ -70,6 +70,7 @@ function Page({ event, photo, mode }: PageProps) {
                     drawsMiddle: true,
                     rsvpMoves: true,
                     pageBackground: null,
+                    opening: null,
                     backdrop: null,
                     defaultLook: null,
                 }}
```

Change `components/feed/layout/FeedThemedPage.stories.tsx`:

```diff
--- a/components/feed/layout/FeedThemedPage.stories.tsx
+++ b/components/feed/layout/FeedThemedPage.stories.tsx
@@ -150,6 +150,7 @@ function FeedColumn({ theme, document = AUTO_LAYOUT, children, mode }: PageProps
         drawsMiddle: true,
         rsvpMoves: false,
         pageBackground: null,
+        opening: null,
         backdrop,
         defaultLook: null,
     };
```

Change `components/feed/layout/FeedTop.stories.tsx`:

```diff
--- a/components/feed/layout/FeedTop.stories.tsx
+++ b/components/feed/layout/FeedTop.stories.tsx
@@ -40,6 +40,7 @@ function TopStory({ extra, ended = false, styledDetails = false, mode = 'single'
         drawsMiddle: frame.middle.length > 0,
         rsvpMoves: false,
         pageBackground: null,
+        opening: null,
         backdrop: null,
         defaultLook: null,
     };
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/invitation/document.test.ts lib/invitation/themeSwitch.test.ts lib/feedThemes.test.ts`
Expected: PASS, 118 tests.

- [ ] **Step 5: Compare with the backend's rule**

Both sides must accept the same values. The files number their shared parts differently, so compare `overrides` with the references resolved.

```bash
OUT=$(cygpath -m "$(mktemp -d)")
JITI_TSCONFIG_PATHS=true npx jiti scripts/save-my-date/export-json-schema.ts "$OUT"
git -C /c/Users/User/IdeaProjects/event_social_media fetch origin staging
git -C /c/Users/User/IdeaProjects/event_social_media show origin/staging:src/main/resources/invitation/invitation-document.schema.json > "$OUT/backend.json"
node -e '
const [app, backend] = ["invitation-document.schema.json", "backend.json"].map((f) => JSON.parse(require("fs").readFileSync(process.argv[1] + "/" + f, "utf8")));
const open = (root, n) => Array.isArray(n) ? n.map((x) => open(root, x)) : n && typeof n === "object" ? (n.$ref ? open(root, root.$defs[n.$ref.split("/").pop()]) : Object.fromEntries(Object.keys(n).sort().map((k) => [k, open(root, n[k])]))) : n;
const [a, b] = [app, backend].map((root) => JSON.stringify(open(root, root.properties.overrides)));
console.log(a === b ? "same" : a + "\n" + b);
' "$OUT"
```

Expected: `same`. Anything else means KAN-348 isn't on the backend's `staging` yet, or its rule differs: stop and fix that first.

- [ ] **Step 6: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/invitation/document.test.ts lib/invitation/themeSwitch.test.ts lib/feedThemes.test.ts lib/invitation/document.ts lib/invitation/themeSwitch.ts hooks/useFeedTop.ts components/feed/layout/FeedThemeFrame.stories.tsx components/feed/layout/FeedThemedPage.stories.tsx components/feed/layout/FeedTop.stories.tsx`
Expected: no output from either.

- [ ] **Step 7: Commit**

```bash
git add lib/invitation/document.test.ts lib/invitation/themeSwitch.test.ts lib/feedThemes.test.ts lib/invitation/document.ts lib/invitation/themeSwitch.ts hooks/useFeedTop.ts components/feed/layout/FeedThemeFrame.stories.tsx components/feed/layout/FeedThemedPage.stories.tsx components/feed/layout/FeedTop.stories.tsx
git commit -m "KAN-349: Save which opening an invitation has" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 3: Which opening an event has, and when it shows

Three plain modules with no React: the list of openings and which one an event has, the "when it shows" rules, and what this device remembers.

**Files:**
- Test: `lib/openings/openings.test.ts`
- Test: `lib/openings/openingRules.test.ts`
- Test: `lib/openings/seenStore.test.ts`
- Create: `lib/openings/openings.ts`
- Create: `lib/openings/openingRules.ts`
- Create: `lib/openings/seenStore.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/openings/openings.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { NO_OPENING, OPENING_SINCE, openingOf } from '@/lib/openings/openings';

const OLD = '2026-05-01T09:00:00Z';

describe('openingOf', () => {
    it("uses the host's choice, for old and new events", () => {
        expect(openingOf('envelope', OLD)).toBe('envelope');
        expect(openingOf(NO_OPENING, OPENING_SINCE)).toBeNull();
    });

    it('gives new events the envelope and older ones none', () => {
        expect(openingOf(null, OPENING_SINCE)).toBe('envelope');
        expect(openingOf(null, OLD)).toBeNull();
    });

    it('gives none when the creation date is not known', () => {
        expect(openingOf(null, null)).toBeNull();
        expect(openingOf(null, '')).toBeNull();
    });

    it('gives the envelope for a choice this version does not know', () => {
        expect(openingOf('scratch-card', OLD)).toBe('envelope');
    });

    // The signed-out page only gets the creation date of events newer than EVERY_SECTION_SINCE (lib/publicFeed.ts).
    it('never starts before the ready invitations', () => {
        expect(Date.parse(OPENING_SINCE)).toBeGreaterThanOrEqual(Date.parse(EVERY_SECTION_SINCE));
    });
});
```

Create `lib/openings/openingRules.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { decideOpening, eventDayHasPassed, type OpeningVisit } from '@/lib/openings/openingRules';

const FIRST_VISIT: OpeningVisit = {
    opening: 'envelope',
    invitation: true,
    isHost: false,
    settled: true,
    seen: false,
    dayPassed: false,
    linked: false,
};

const decide = (changes: Partial<OpeningVisit> = {}) => decideOpening({ ...FIRST_VISIT, ...changes });

describe('decideOpening', () => {
    it("plays on a guest's first visit", () => {
        expect(decide()).toBe('play');
    });

    it.each<[string, Partial<OpeningVisit>]>([
        ['on Social Feed or in edit mode', { invitation: false }],
        ['for hosts and co-hosts', { isHost: true }],
        ['on an event without one', { opening: null }],
        ['once this device has seen it', { seen: true }],
        ['after the event day', { dayPassed: true }],
        ['on a link to a section or a post', { linked: true }],
    ])('does not play %s', (_when, changes) => {
        expect(decide(changes)).toBe('no');
    });

    it('waits until the browser has looked whether it was seen', () => {
        expect(decide({ seen: undefined })).toBe('wait');
    });

    it('waits for the role and the saved layout', () => {
        expect(decide({ settled: false })).toBe('wait');
        expect(decide({ settled: false, opening: null })).toBe('wait');
    });

    it('never holds a page that cannot have it', () => {
        expect(decide({ seen: undefined, opening: null })).toBe('no');
        expect(decide({ seen: undefined, isHost: true })).toBe('no');
        expect(decide({ settled: false, seen: true })).toBe('no');
        expect(decide({ settled: false, dayPassed: true })).toBe('no');
    });
});

describe('eventDayHasPassed', () => {
    const event = (startAt: string | null) =>
        ({ schedule: { startAt, timezone: 'Europe/Athens' }, sessions: [] }) as unknown as EventDetailResponseDto;

    it("counts the day in the event's time zone", () => {
        // 22:30 UTC on the 4th is already the 5th in Athens.
        const party = event('2026-07-04T15:00:00Z');
        expect(eventDayHasPassed(party, Date.parse('2026-07-04T20:00:00Z'))).toBe(false);
        expect(eventDayHasPassed(party, Date.parse('2026-07-04T22:30:00Z'))).toBe(true);
    });

    it('never passes without a date', () => {
        expect(eventDayHasPassed(event(null), Date.parse('2030-01-01T00:00:00Z'))).toBe(false);
    });
});
```

Create `lib/openings/seenStore.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';

import { markOpeningSeen, openingSeen, subscribeOpeningSeen } from '@/lib/openings/seenStore';

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('seenStore', () => {
    it('remembers each event by itself', () => {
        markOpeningSeen('e-1');
        expect(openingSeen('e-1')).toBe(true);
        expect(openingSeen('e-2')).toBe(false);
    });

    it('tells the page once', () => {
        const listener = vi.fn();
        const stop = subscribeOpeningSeen(listener);
        markOpeningSeen('e-3');
        markOpeningSeen('e-3');
        stop();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('remembers for the visit when the browser blocks storage', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('blocked');
        });
        expect(openingSeen('e-4')).toBe(false);
        markOpeningSeen('e-4');
        expect(openingSeen('e-4')).toBe(true);
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/openings/openings.test.ts lib/openings/openingRules.test.ts lib/openings/seenStore.test.ts`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Create `lib/openings/openings.ts`:

```ts
// The openings an invitation can arrive in (docs/superpowers/specs/2026-12-25-invitation-openings-design.md). Adding one:
// its id here, its name under InvitationOpening.names, and its component in lib/openings/registry.ts.
export const OPENING_IDS = ['envelope'] as const;
export type OpeningId = (typeof OPENING_IDS)[number];

// What a layout saves when its host wants none.
export const NO_OPENING = 'none';
export const DEFAULT_OPENING: OpeningId = 'envelope';

// Events created from this moment on arrive in an envelope. Move it to the release day in the release, with
// EVERY_SECTION_SINCE and never before it: the signed-out page only gets the creation date of events newer than that.
export const OPENING_SINCE = '2026-12-25T00:00:00Z';

export function isOpeningId(value: string): value is OpeningId {
    return (OPENING_IDS as readonly string[]).includes(value);
}

// saved: the host's choice (overrides.opening), or null. One from a newer version of the app gets the envelope.
export function openingOf(saved: string | null, createdAt: string | null): OpeningId | null {
    if (saved === NO_OPENING) return null;
    if (saved !== null) return isOpeningId(saved) ? saved : DEFAULT_OPENING;
    return Date.parse(createdAt ?? '') >= Date.parse(OPENING_SINCE) ? DEFAULT_OPENING : null;
}
```

Create `lib/openings/openingRules.ts`:

```ts
import type { EventDetailResponseDto } from '@/lib/api/types';
import { eventDayOf, todayFor } from '@/lib/feedMode';
import type { OpeningId } from '@/lib/openings/openings';

export type OpeningVisit = {
    // The event's opening, as far as the page knows it.
    opening: OpeningId | null;
    // The page shows the Invitation and nobody is editing it.
    invitation: boolean;
    // Hosts and co-hosts.
    isHost: boolean;
    // The viewer's role and the saved layout have loaded.
    settled: boolean;
    // This device has opened or skipped it; undefined until the browser has looked.
    seen: boolean | undefined;
    dayPassed: boolean;
    // The link leads to one section or post.
    linked: boolean;
};

// 'wait': it may play, but something isn't known yet, so the page keeps its loading state.
export type OpeningDecision = 'play' | 'wait' | 'no';

export function decideOpening({ opening, invitation, isHost, settled, seen, dayPassed, linked }: OpeningVisit): OpeningDecision {
    if (!invitation || linked || dayPassed || seen) return 'no';
    if (settled && (isHost || !opening)) return 'no';
    return settled && seen === false ? 'play' : 'wait';
}

// In the event's time zone. An event with no date hasn't passed.
export function eventDayHasPassed(event: Pick<EventDetailResponseDto, 'schedule' | 'sessions'>, now?: number): boolean {
    const day = eventDayOf(event);
    return day !== null && todayFor(event, now) > day;
}
```

Create `lib/openings/seenStore.ts`:

```ts
// Whether this device has opened or skipped an event's opening. localStorage when the browser allows it; a blocked or
// full store remembers for this visit only (as lib/feedModeStore.ts).
const memory = new Set<string>();
const listeners = new Set<() => void>();

function key(eventId: string): string {
    return `storywall.openingSeen.${eventId}`;
}

export function openingSeen(eventId: string): boolean {
    if (memory.has(eventId)) return true;
    try {
        return window.localStorage.getItem(key(eventId)) !== null;
    } catch {
        return false;
    }
}

// The server can't know: undefined until the browser has looked.
export function serverOpeningSeen(): undefined {
    return undefined;
}

export function markOpeningSeen(eventId: string): void {
    if (openingSeen(eventId)) return;
    try {
        window.localStorage.setItem(key(eventId), '1');
    } catch {
        memory.add(eventId);
    }
    listeners.forEach((listener) => listener());
}

export function subscribeOpeningSeen(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/openings/openings.test.ts lib/openings/openingRules.test.ts lib/openings/seenStore.test.ts`
Expected: PASS, 20 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/openings/openings.test.ts lib/openings/openingRules.test.ts lib/openings/seenStore.test.ts lib/openings/openings.ts lib/openings/openingRules.ts lib/openings/seenStore.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/openings/openings.test.ts lib/openings/openingRules.test.ts lib/openings/seenStore.test.ts lib/openings/openings.ts lib/openings/openingRules.ts lib/openings/seenStore.ts
git commit -m "KAN-349: Rules for when an opening shows" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 4: Colours, fonts and pictures

Everything an opening is drawn with, worked out from the theme the invitation wears. Text that is hard to read is darkened until it reaches 4.5:1.

**Files:**
- Test: `lib/openings/openingLook.test.ts`
- Create: `lib/openings/openingLook.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/openings/openingLook.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { contrastRatio } from '@/lib/contrast';
import { DEFAULT_LOOKS } from '@/lib/defaultLook';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext, type MediaResolver } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { liningOf, openingLook, type OpeningLookSource, openingPictures, pageStyle, topStyle } from '@/lib/openings/openingLook';

const slot = (name: string) => ({ mode: 'cover' as const, mobile: { mediaId: `${name}-m` }, desktop: { mediaId: `${name}-d` }, stableRepeat: false });
const media: MediaResolver = (id) => `/${id}.webp`;

function look(theme: Partial<ThemeDesign>, page: Partial<OpeningLookSource> = {}) {
    const design = { ...SAMPLE_THEME, ...theme };
    const ctx = buildRenderContext({ schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] }, design, media);
    return openingLook({ ctx, backdrop: null, pageBackground: null, defaultLook: null, ...page });
}

const WEDDING = { primary: '#b89c75', secondary: '#efe7ec', text: '#92763a', buttonBg: '#93794d' };
const backdrop = (tiled: boolean) =>
    ({ color: '#FBF7F2', image: { mobile: '/content-m.webp', desktop: '/content-d.webp' }, tiled }) as OpeningLookSource['backdrop'];

describe('openingLook', () => {
    it("mixes the paper and the seal from the theme's colours", () => {
        const { paper, seal, line } = look({ colors: WEDDING });
        expect(line).toBe('#b89c75');
        expect(paper).toBe('#ECE4DA');
        expect(seal).toBe('#8B6C44');
    });

    it('takes the line colour for the seal without a button colour', () => {
        const { buttonBg: _none, ...colors } = WEDDING;
        expect(look({ colors }).seal).toBe('#AB8B67');
    });

    // Every look the app draws by itself, and three that start out hard to read.
    it.each([
        ...Object.values(DEFAULT_LOOKS).map(({ theme }) => theme.colors),
        WEDDING,
        { primary: '#f09d9d', secondary: '#ffffff', text: '#db667e' },
        { primary: '#fff', secondary: '#ffffff', text: '#ffffff' },
    ])('writes on the paper in a colour that reads: $text on $primary', (colors) => {
        const { ink, paper } = look({ colors });
        expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
    });

    it('draws on the page the invitation has', () => {
        expect(pageStyle(look({}), false)).toEqual({ background: '#FFFFFF' });
        expect(pageStyle(look({}, { pageBackground: '#112233' }), false)).toEqual({ background: '#112233' });
        expect(pageStyle(look({}, { defaultLook: DEFAULT_LOOKS.wedding }), false).background).toContain('linear-gradient');
        expect(pageStyle(look({}, { backdrop: backdrop(false) }), true)).toMatchObject({
            backgroundColor: '#FBF7F2',
            backgroundImage: 'url("/content-d.webp")',
            backgroundSize: 'cover',
        });
        expect(pageStyle(look({}, { backdrop: backdrop(true) }), false)).toMatchObject({ backgroundSize: '390px auto', backgroundRepeat: 'repeat' });
    });

    it("uses the theme's own pictures, and lists the ones to wait for", () => {
        const themed = look({ backgrounds: { ...SAMPLE_THEME.backgrounds, top: slot('top') } }, { backdrop: backdrop(false) });
        expect(topStyle(themed, false).backgroundImage).toBe('url("/top-m.webp")');
        expect(liningOf(themed, true)).toBe('/content-d.webp');
        expect(openingPictures(themed, false)).toEqual(['/content-m.webp', '/top-m.webp']);
        // A tile would be blown up in the lining.
        expect(liningOf(look({}, { backdrop: backdrop(true) }), true)).toBeNull();
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/openings/openingLook.test.ts`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Create `lib/openings/openingLook.ts`:

```ts
import type { CSSProperties } from 'react';

import type { FeedTopView } from '@/hooks/useFeedTop';
import { contrastRatio, MIN_INK_CONTRAST, mixColors } from '@/lib/contrast';
import { defaultLookWash } from '@/lib/defaultLook';
import { colorInputValue } from '@/lib/invitation/colorInput';
import { cssUrl } from '@/lib/invitation/render';

export type OpeningPicture = { mobile: string; desktop: string };

// The colours, fonts and pictures an opening is drawn with, all from the theme the invitation wears.
export type OpeningLook = {
    // The theme's own line colour, and the text colour of what stands on the page's background.
    line: string;
    text: string;
    paper: string;
    // The paper in shade, in light, and the darkest shade.
    side: string;
    low: string;
    dark: string;
    // Text on the paper.
    ink: string;
    seal: string;
    titleFont: string;
    bodyFont: string;
    // The invitation's page: its colour, and the theme's picture or the default look's gradient over it.
    page: { color: string; picture: OpeningPicture | null; tiled: boolean; wash: string | null };
    // The theme's picture at the invitation's top.
    top: OpeningPicture | null;
};

const INK_END = '#1C1408';

function readableInk(paper: string, text: string): string {
    for (let amount = 0.22; amount < 1; amount += 0.06) {
        const ink = mixColors(text, INK_END, amount);
        if (contrastRatio(ink, paper) >= MIN_INK_CONTRAST) return ink;
    }
    return INK_END;
}

export type OpeningLookSource = Pick<FeedTopView, 'ctx' | 'backdrop' | 'pageBackground' | 'defaultLook'>;

export function openingLook({ ctx, backdrop, pageBackground, defaultLook }: OpeningLookSource): OpeningLook {
    const { colors, backgrounds } = ctx.theme;
    const line = colorInputValue(colors.primary, '#b89c75');
    const text = colorInputValue(colors.text, '#3d3428');
    const paper = mixColors('#FFFFFF', line, 0.27);
    const { mobile, desktop } = backgrounds.top;
    const topMobile = mobile && ctx.media(mobile.mediaId);
    const topDesktop = desktop && ctx.media(desktop.mediaId);
    const top = topMobile ?? topDesktop;
    return {
        line,
        text: ctx.textColor,
        paper,
        side: mixColors(paper, line, 0.16),
        low: mixColors(paper, '#FFFFFF', 0.28),
        dark: mixColors(line, '#2A2015', 0.35),
        ink: readableInk(paper, text),
        seal: mixColors(colorInputValue(colors.buttonBg, line), '#5A1F10', 0.14),
        titleFont: ctx.titleFont,
        bodyFont: ctx.bodyFont,
        page: {
            color: pageBackground ?? backdrop?.color ?? '#FFFFFF',
            picture: backdrop?.image ?? null,
            tiled: backdrop?.tiled ?? false,
            wash: defaultLook && defaultLookWash(defaultLook),
        },
        top: top ? { mobile: top, desktop: topDesktop ?? top } : null,
    };
}

export const pictureFor = (picture: OpeningPicture, wide: boolean) => (wide ? picture.desktop : picture.mobile);

// The page's own background, for whatever the opening stands on.
export function pageStyle({ page }: OpeningLook, wide: boolean): CSSProperties {
    const { color, picture, tiled, wash } = page;
    if (!picture) return { background: wash ?? color };
    return {
        backgroundColor: color,
        backgroundImage: cssUrl(pictureFor(picture, wide)),
        backgroundPosition: 'center top',
        ...(tiled ? { backgroundSize: `${wide ? 720 : 390}px auto`, backgroundRepeat: 'repeat' } : { backgroundSize: 'cover' }),
    };
}

// The invitation's top: the theme's picture there, or the page's background.
export function topStyle(look: OpeningLook, wide: boolean): CSSProperties {
    if (!look.top) return pageStyle(look, wide);
    return {
        backgroundColor: look.page.color,
        backgroundImage: cssUrl(pictureFor(look.top, wide)),
        backgroundPosition: 'center top',
        backgroundSize: 'cover',
    };
}

// A theme's picture big enough to line an envelope with; a small tile would be blown up.
export const liningOf = ({ page }: OpeningLook, wide: boolean) => (page.picture && !page.tiled ? pictureFor(page.picture, wide) : null);

// What has to have loaded before the opening shows.
export function openingPictures(look: OpeningLook, wide: boolean): string[] {
    return [look.page.picture, look.top].flatMap((picture) => (picture ? [pictureFor(picture, wide)] : []));
}
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/openings/openingLook.test.ts`
Expected: PASS, 14 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/openings/openingLook.test.ts lib/openings/openingLook.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/openings/openingLook.test.ts lib/openings/openingLook.ts
git commit -m "KAN-349: Draw openings in the invitation's own colours" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 5: What an opening writes

The seal's mark (initials, heart or star), the title's lines and size, and the date. `opening.ts` is what every opening component receives.

**Files:**
- Test: `lib/openings/openingNames.test.ts`
- Test: `lib/openings/titleSize.test.ts`
- Test: `lib/openings/openingWords.test.ts`
- Create: `lib/openings/openingNames.ts`
- Create: `lib/openings/opening.ts`
- Create: `lib/openings/titleSize.ts`
- Create: `lib/openings/openingWords.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/openings/openingNames.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { sealMark, titleLines } from '@/lib/openings/openingNames';

const initials = (first: string, second: string) => ({ kind: 'initials', first, second });

describe('sealMark', () => {
    it.each([
        ['Μαρία & Γιώργος', 'Μ', 'Γ'],
        ['Άννα + Ίων', 'Α', 'Ι'],
        ['έλενα και όθων', 'Ε', 'Ο'],
        ['Mary and John', 'M', 'J'],
        ['Μαρία&Γιώργος', 'Μ', 'Γ'],
        ['Άννα-Μαρία & Νίκος', 'Α', 'Ν'],
        ['Μαρία Παππά & Γιώργος Νικολάου', 'Μ', 'Γ'],
    ])('writes the initials of %s', (title, first, second) => {
        expect(sealMark(title, 'WEDDING')).toEqual(initials(first, second));
    });

    it.each([
        ['one name', 'Μαρία'],
        ['three names', 'Μαρία & Γιώργος & Νίκος'],
        ['a list', 'Μαρία, Γιώργος & Νίκος'],
        ['a word before the names', 'Γάμος Μαρίας & Γιώργου'],
        ['two kinds of event', 'Γάμος & Βάπτιση'],
        ['a sentence', 'Our wedding and party'],
        ['nothing', '  '],
    ])('draws a heart for %s', (_what, title) => {
        expect(sealMark(title, 'WEDDING')).toEqual({ kind: 'heart' });
    });

    it('draws a heart for families and a star for the rest', () => {
        for (const type of ['WEDDING', 'BAPTISM', 'BABY_SHOWER', 'GENDER_REVEAL']) expect(sealMark('Η γιορτή μας', type).kind).toBe('heart');
        for (const type of ['BIRTHDAY', 'GRADUATION', 'SOCIAL_EVENT', undefined]) expect(sealMark('Η γιορτή μας', type).kind).toBe('star');
    });
});

describe('titleLines', () => {
    it("stacks a couple's names with the host's own joiner", () => {
        expect(titleLines('Μαρία & Γιώργος', true)).toEqual(['Μαρία', '&', 'Γιώργος']);
        expect(titleLines('Μαρία και Γιώργος', true)).toEqual(['Μαρία', 'και', 'Γιώργος']);
    });

    it('keeps any other title, or one line when asked', () => {
        expect(titleLines('Η βάπτιση της Νεφέλης', true)).toEqual(['Η βάπτιση της Νεφέλης']);
        expect(titleLines('Μαρία & Γιώργος', false)).toEqual(['Μαρία & Γιώργος']);
    });
});
```

Create `lib/openings/titleSize.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { titleSize } from '@/lib/openings/titleSize';

const BOX = { width: 340, height: 160 };

describe('titleSize', () => {
    it('keeps the full size when the title fits', () => {
        expect(titleSize(['Μαρία', '&', 'Γιώργος'], 44, BOX)).toBe(44);
    });

    it('shrinks for a long name', () => {
        const size = titleSize(['Κωνσταντίνος-Παναγιώτης', '&', 'Μαρία'], 44, BOX);
        expect(size).toBeLessThan(30);
        expect(size * 0.56 * 'Κωνσταντίνος-Παναγιώτης'.length).toBeLessThanOrEqual(BOX.width);
    });

    it('shrinks for a long title', () => {
        const title = 'Γάμος Κωνσταντίνας & Αλέξανδρου και βάπτιση του μικρού Νικόλα';
        expect(titleSize([title], 38, BOX)).toBeLessThan(38);
    });

    it('never goes below 14px', () => {
        expect(titleSize(['α'.repeat(400)], 44, BOX)).toBe(14);
    });
});
```

Create `lib/openings/openingWords.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { openingWords } from '@/lib/openings/openingWords';

const event = (startAt: string | null) =>
    ({
        title: 'Μαρία & Γιώργος',
        eventType: 'WEDDING',
        schedule: { startAt, timezone: 'Europe/Athens' },
        sessions: [],
    }) as unknown as EventDetailResponseDto;

describe('openingWords', () => {
    it("writes the event day in its own time zone, in the page's language", () => {
        // 22:30 UTC on the 28th is the 29th in Athens.
        const wedding = event('2027-08-28T22:30:00Z');
        expect(openingWords(wedding, 'el').date).toBe('Κυριακή 29 Αυγούστου 2027');
        expect(openingWords(wedding, 'en').date).toBe('Sunday, 29 August 2027');
    });

    it('leaves the date out without one', () => {
        expect(openingWords(event(null), 'el')).toEqual({
            title: 'Μαρία & Γιώργος',
            mark: { kind: 'initials', first: 'Μ', second: 'Γ' },
            date: null,
        });
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/openings/openingNames.test.ts lib/openings/titleSize.test.ts lib/openings/openingWords.test.ts`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Create `lib/openings/openingNames.ts`:

```ts
// What an opening writes: the event's title, and the couple's initials on the seal.

export type SealMark = { kind: 'initials'; first: string; second: string } | { kind: 'heart' } | { kind: 'star' };

type TwoNames = { first: string; joiner: string; second: string };

const JOINED = /^(.+?)(?:\s*([&+])\s*|\s+(και|and)\s+)(.+)$/iu;
// "Wedding & baptism" isn't a couple.
const NOT_NAMES = new Set(['γάμος', 'γάμου', 'βάπτιση', 'βάφτιση', 'wedding', 'baptism', 'christening']);
const HEART_TYPES = new Set(['WEDDING', 'BAPTISM', 'BABY_SHOWER', 'GENDER_REVEAL']);

const wordsOf = (text: string) => text.split(/\s+/);

function isName(text: string): boolean {
    return /^[\p{L}\p{M}'’.\- ]+$/u.test(text) && !wordsOf(text).some((word) => NOT_NAMES.has(word.toLocaleLowerCase('el')));
}

// The two names of a title that is only that: both sides names, both with or both without a surname. Null for any other
// title, as "Μαρίας & Γιώργου" with a word before them.
export function twoNames(title: string): TwoNames | null {
    const match = JOINED.exec(title.trim());
    if (!match) return null;
    const [, first, sign, word, second] = match;
    if (!isName(first) || !isName(second) || wordsOf(first).length !== wordsOf(second).length || JOINED.test(second)) return null;
    return { first, joiner: sign ?? word, second };
}

function initial(name: string): string {
    const plain = name.normalize('NFD').replace(/\p{M}/gu, '');
    return (/\p{L}/u.exec(plain)?.[0] ?? '').toLocaleUpperCase('el');
}

export function sealMark(title: string, eventType: string | null | undefined): SealMark {
    const names = twoNames(title);
    if (names) return { kind: 'initials', first: initial(names.first), second: initial(names.second) };
    return { kind: HEART_TYPES.has(eventType ?? '') ? 'heart' : 'star' };
}

// The lines the title is written in: a couple's names one over the other, or the title as it is.
export function titleLines(title: string, stacked: boolean): string[] {
    const names = stacked ? twoNames(title) : null;
    return names ? [names.first, names.joiner, names.second] : [title.trim()];
}
```

Create `lib/openings/opening.ts`:

```ts
import type { ComponentType } from 'react';

import type { OpeningLook } from '@/lib/openings/openingLook';
import type { SealMark } from '@/lib/openings/openingNames';

export type Size = { width: number; height: number };

// Where the guest tapped, from the screen's top left.
export type OpeningTap = { x: number; y: number };

export type OpeningWords = { title: string; mark: SealMark; date: string | null };

// What every opening gets. It knows nothing about guests, storage or the page: it draws itself over the whole screen,
// opens from the tap and says when it has finished.
export type OpeningProps = OpeningWords & {
    look: OpeningLook;
    size: Size;
    // Null in a picture of the opening, which has no hint and doesn't move.
    hint: string | null;
    // Null while it is closed.
    tap: OpeningTap | null;
    onEnd: () => void;
    // Stories: stop at this moment of the movement, in milliseconds, instead of playing it.
    at?: number;
};

export type OpeningComponent = ComponentType<OpeningProps>;

// A computer, where the envelope stands upright. The themes' computer pictures start at the same width.
export const WIDE_FROM = 760;
export const isWide = ({ width, height }: Size) => width >= WIDE_FROM && width > height;
```

Create `lib/openings/titleSize.ts`:

```ts
import type { Size } from '@/lib/openings/opening';

// How wide a letter is and how tall a line is, for one pixel of size. The invitation's fonts run from narrow scripts to
// wide capitals: this is on the wide side, so a title never leaves its place.
const LETTER = 0.56;
export const TITLE_LINE = 1.08;
const SMALLEST = 14;

const longestWord = (line: string) => Math.max(...line.split(/\s+/).map((word) => word.length));

// The biggest size, up to `biggest`, at which the lines fit the box.
export function titleSize(lines: readonly string[], biggest: number, box: Size): number {
    for (let size = Math.floor(biggest); size > SMALLEST; size -= 1) {
        const letter = size * LETTER;
        const wordsFit = lines.every((line) => longestWord(line) * letter <= box.width);
        const rows = lines.reduce((sum, line) => sum + Math.ceil((line.length * letter) / box.width), 0);
        if (wordsFit && rows * size * TITLE_LINE <= box.height) return size;
    }
    return SMALLEST;
}
```

Create `lib/openings/openingWords.ts`:

```ts
import type { EventDetailResponseDto } from '@/lib/api/types';
import { formatDate } from '@/lib/datetime';
import { eventDayOf } from '@/lib/feedMode';
import type { OpeningWords } from '@/lib/openings/opening';
import { sealMark } from '@/lib/openings/openingNames';

type WordsEvent = Pick<EventDetailResponseDto, 'title' | 'eventType' | 'schedule' | 'sessions'>;

// What an opening writes for this event: its title, the seal's mark and the event day, as the invitation's language says it.
export function openingWords(event: WordsEvent, locale: string): OpeningWords {
    const day = eventDayOf(event);
    return {
        title: event.title,
        mark: sealMark(event.title, event.eventType),
        date:
            day &&
            formatDate(locale === 'en' ? 'en-GB' : 'el', `${day}T12:00:00Z`, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
            }),
    };
}
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/openings/openingNames.test.ts lib/openings/titleSize.test.ts lib/openings/openingWords.test.ts`
Expected: PASS, 23 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/openings/openingNames.test.ts lib/openings/titleSize.test.ts lib/openings/openingWords.test.ts lib/openings/openingNames.ts lib/openings/opening.ts lib/openings/titleSize.ts lib/openings/openingWords.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/openings/openingNames.test.ts lib/openings/titleSize.test.ts lib/openings/openingWords.test.ts lib/openings/openingNames.ts lib/openings/opening.ts lib/openings/titleSize.ts lib/openings/openingWords.ts
git commit -m "KAN-349: An opening's title, initials and date" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 6: How an opening moves

A timeline is a list of moves of named parts, played with the browser's own animations. jsdom has none, so the tests use a small stand-in (`stubAnimations`).

**Files:**
- Create: `lib/openings/__fixtures__/animations.ts`
- Test: `lib/openings/timeline.test.ts`
- Test: `lib/openings/envelope.test.ts`
- Create: `lib/openings/timeline.ts`
- Create: `lib/openings/envelope.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/openings/__fixtures__/animations.ts`:

```ts
import { onTestFinished, vi } from 'vitest';

type Played = {
    element: Element;
    frames: Keyframe[];
    options: KeyframeAnimationOptions;
    finish: () => void;
    cancel: ReturnType<typeof vi.fn>;
};

// jsdom has no animations: lists each one started, in order, and lets a test finish it.
export function stubAnimations(): Played[] {
    const played: Played[] = [];
    Element.prototype.animate = function animate(this: Element, frames, options) {
        let finish = () => undefined as void;
        const finished = new Promise<void>((resolve) => {
            finish = resolve;
        });
        const cancel = vi.fn();
        played.push({ element: this, frames: frames as Keyframe[], options: options as KeyframeAnimationOptions, finish, cancel });
        return { finished, cancel } as unknown as Animation;
    };
    onTestFinished(() => {
        delete (Element.prototype as Partial<Element>).animate;
    });
    return played;
}
```

Create `lib/openings/timeline.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';

import { stubAnimations } from '@/lib/openings/__fixtures__/animations';
import { fadeAway, playTimeline, type Timeline } from '@/lib/openings/timeline';

const TIMELINE: Timeline = {
    moves: [{ part: 'card', frames: [{ opacity: 0 }, { opacity: 1 }], duration: 100, delay: 20, easing: 'linear' }],
    fade: { delay: 120, duration: 50 },
};

function draw() {
    const root = document.createElement('div');
    root.innerHTML = '<i data-part="shadow card"></i><i data-part="card"></i><i data-part="cardboard"></i>';
    return root;
}

afterEach(() => vi.unstubAllGlobals());

describe('playTimeline', () => {
    it('moves every part with the name, then fades the whole', async () => {
        const played = stubAnimations();
        const root = draw();
        const onEnd = vi.fn();
        playTimeline(root, TIMELINE, onEnd);

        expect(played.map(({ element }) => element)).toEqual([root.children[0], root.children[1], root]);
        expect(played[0].options).toMatchObject({ duration: 100, delay: 20, fill: 'forwards' });
        expect(played[2].options).toMatchObject({ delay: 120, duration: 50 });

        expect(onEnd).not.toHaveBeenCalled();
        played[2].finish();
        await vi.waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    });

    it('says nothing once stopped', async () => {
        const played = stubAnimations();
        const onEnd = vi.fn();
        const stop = playTimeline(draw(), TIMELINE, onEnd);
        stop();
        played[2].finish();
        await Promise.resolve();
        expect(onEnd).not.toHaveBeenCalled();
        expect(played.every(({ cancel }) => cancel.mock.calls.length === 1)).toBe(true);
    });

    it('ends at once in a browser without animations', () => {
        const onEnd = vi.fn();
        playTimeline(draw(), TIMELINE, onEnd);
        expect(onEnd).toHaveBeenCalledTimes(1);
    });
});

describe('fadeAway', () => {
    it('ends at once without an element or animations', () => {
        const onEnd = vi.fn();
        fadeAway(null, 250, onEnd);
        fadeAway(draw(), 250, onEnd);
        expect(onEnd).toHaveBeenCalledTimes(2);
    });
});
```

Create `lib/openings/envelope.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { cardAt, cardCut, envelopeLayout, envelopeTimeline } from '@/lib/openings/envelope';

const PHONE = { width: 390, height: 844 };
const COMPUTER = { width: 1440, height: 900 };

describe('envelopeLayout', () => {
    it('fills a phone', () => {
        expect(envelopeLayout(PHONE)).toMatchObject({ wide: false, envelope: { left: 0, top: 0, width: 390, height: 844 } });
    });

    it('stands upright on a computer, with room for the open flap and the hint', () => {
        const { envelope, flap, hint, wide } = envelopeLayout(COMPUTER);
        expect(wide).toBe(true);
        expect(envelope.height).toBeGreaterThan(envelope.width);
        expect(envelope.top - flap).toBeGreaterThan(0);
        expect(hint + 30).toBeLessThan(COMPUTER.height);
    });

    it('fills a tablet held upright', () => {
        expect(envelopeLayout({ width: 820, height: 1180 }).wide).toBe(false);
    });

    it.each([PHONE, COMPUTER, { width: 320, height: 568 }, { width: 844, height: 390 }])(
        'keeps the card inside the envelope on $width x $height',
        (screen) => {
            const { card, envelope } = envelopeLayout(screen);
            const shown = (screen.height - card.cut.top - card.cut.bottom) * card.scale;
            expect((screen.width - card.cut.left - card.cut.right) * card.scale).toBeLessThanOrEqual(envelope.width);
            expect(card.rest - shown / 2).toBeGreaterThanOrEqual(envelope.top);
            expect(card.cut.left).toBeGreaterThanOrEqual(0);
        },
    );
});

describe('envelopeTimeline', () => {
    it.each([PHONE, COMPUTER])('ends with the card on the whole screen, then fades, on $width x $height', (screen) => {
        const layout = envelopeLayout(screen);
        const { moves, fade } = envelopeTimeline(layout);
        const grows = moves.find(({ part }) => part === 'card')!;
        expect(grows.frames).toEqual([
            { transform: cardAt(layout.card, layout.card.out), clipPath: cardCut(layout.card) },
            { transform: 'translateY(0px) scale(1)', clipPath: 'inset(0px 0px 0px 0px round 0px)' },
        ]);
        expect(fade.delay).toBeGreaterThanOrEqual(Math.max(...moves.map(({ delay, duration }) => delay + duration)));
        // About 3 seconds in all.
        expect(fade.delay + fade.duration).toBeLessThan(3100);
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/openings/timeline.test.ts lib/openings/envelope.test.ts`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Create `lib/openings/timeline.ts`:

```ts
// How an opening moves: a list of moves of its named parts (data-part), then a fade of the whole of it. The browser's own
// animations play it, so it stays smooth while the page underneath loads.

export type Move = { part: string; frames: Keyframe[]; duration: number; delay: number; easing: string };
export type Timeline = {
    moves: Move[];
    // The last thing: the opening fades into the page. A duration of 0 takes it away at once, with no fade on the whole of it.
    fade: { delay: number; duration: number };
};

export const EASE_OUT = 'cubic-bezier(.23,1,.32,1)';
export const EASE_MOVE = 'cubic-bezier(.65,0,.2,1)';

// Every opening starts with these: the hint leaves and the seal is pressed.
export const START_MOVES: Move[] = [
    { part: 'hint', frames: [{ opacity: 1 }, { opacity: 0 }], duration: 220, delay: 0, easing: 'ease-out' },
    {
        part: 'seal',
        frames: [{ transform: 'scale(1)' }, { transform: 'scale(.93)' }, { transform: 'scale(1)' }],
        duration: 300,
        delay: 0,
        easing: 'ease-in-out',
    },
];

function animate(root: HTMLElement, { moves, fade }: Timeline): { parts: Animation[]; last: Animation } {
    const parts = moves.flatMap(({ part, frames, duration, delay, easing }) =>
        Array.from(root.querySelectorAll<HTMLElement>(`[data-part~="${part}"]`)).map((element) =>
            element.animate(frames, { duration, delay, easing, fill: 'forwards' }),
        ),
    );
    const last = root.animate(fade.duration > 0 ? [{ opacity: 1 }, { opacity: 0 }] : [], { ...fade, easing: 'ease-out', fill: 'forwards' });
    return { parts, last };
}

// Plays it and says when it has ended; at once in a browser that can't. Returns how to stop it.
export function playTimeline(root: HTMLElement, timeline: Timeline, onEnd: () => void): () => void {
    if (typeof root.animate !== 'function') {
        onEnd();
        return () => undefined;
    }
    const { parts, last } = animate(root, timeline);
    let stopped = false;
    last.finished.then(
        () => !stopped && onEnd(),
        () => undefined,
    );
    return () => {
        stopped = true;
        [...parts, last].forEach((animation) => animation.cancel());
    };
}

// One moment of it, held as plain styles (the visual check would run a paused animation to its end) and without the last
// fade, so a late moment shows how it ends.
export function holdTimeline(root: HTMLElement, timeline: Timeline, at: number): void {
    if (typeof root.animate !== 'function') return;
    const { parts, last } = animate(root, timeline);
    last.cancel();
    parts.forEach((animation) => {
        animation.pause();
        animation.currentTime = at;
    });
    parts.forEach((animation) => animation.commitStyles());
    parts.forEach((animation) => animation.cancel());
}

export function fadeAway(element: HTMLElement | null, duration: number, onEnd: () => void): void {
    if (typeof element?.animate !== 'function') {
        onEnd();
        return;
    }
    element.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'ease-out', fill: 'forwards' }).finished.then(onEnd, onEnd);
}
```

Create `lib/openings/envelope.ts`:

```ts
import { isWide, type Size } from '@/lib/openings/opening';
import { EASE_MOVE, START_MOVES, type Timeline } from '@/lib/openings/timeline';

type Box = Size & { left: number; top: number };

// Where everything in the envelope is, in pixels of the screen.
export type EnvelopeLayout = {
    wide: boolean;
    screen: Size;
    envelope: Box;
    // How far down the envelope the flap reaches, the pocket's V dips, and its lower fold rises to.
    flap: number;
    dip: number;
    apex: number;
    // The seal's middle, down from the envelope's top.
    seal: { size: number; top: number };
    // The title's middle, down from the envelope's top.
    title: Size & { size: number; top: number };
    // The hint's top on the screen.
    hint: number;
    card: {
        // The middle of the invitation's title on the full screen: the card grows from it.
        origin: number;
        // The card is the invitation's top made small: this small, and cut to this box.
        scale: number;
        cut: { left: number; right: number; top: number; bottom: number };
        radius: number;
        border: number;
        // The middle of the card inside the envelope, and pulled out of it.
        rest: number;
        out: number;
    };
};

const PHONE = { flap: 0.5, dip: 0.46, apex: 0.43, seen: 0.56, rise: 0.24, title: 0.735 };
const COMPUTER = { flap: 0.44, dip: 0.4, apex: 0.37, seen: 0.86, rise: 0.62, title: 0.755 };

// Where the invitation's title is drawn on the card, down the screen.
const TITLE_AT = 0.44;

export function envelopeLayout(screen: Size): EnvelopeLayout {
    const { width: W, height: H } = screen;
    const wide = isWide(screen);
    const shape = wide ? COMPUTER : PHONE;
    // A phone is the envelope; a computer shows an upright one a little under the middle, with room for its open flap.
    const height = wide ? H * 0.6 : H;
    const width = wide ? height / 1.36 : W;
    const envelope = { left: (W - width) / 2, top: wide ? H * 0.3 : 0, width, height };
    // One pixel of the design, drawn on a 390px phone and on a 372px envelope.
    const unit = wide ? height / 372 : Math.min(1.5, Math.max(0.8, W / 390));
    const seal = (wide ? 84 : 104) * unit;

    const origin = Math.round(H * TITLE_AT);
    const cardWidth = width * (wide ? 0.88 : 0.82);
    const scale = wide ? 0.6 : cardWidth / W;
    const halfHeight = (height * shape.seen) / scale / 2;
    const halfWidth = Math.min(W / 2, cardWidth / scale / 2);
    const rest = envelope.top + height * (wide ? 0.03 + shape.seen / 2 : 0.66);

    return {
        wide,
        screen,
        envelope,
        flap: height * shape.flap,
        dip: height * shape.dip,
        apex: height * shape.apex,
        seal: { size: seal, top: height * shape.flap - seal * 0.12 },
        title: { size: (wide ? 32 : 44) * unit, top: height * shape.title, width: width * 0.88, height: height * (wide ? 0.3 : 0.24) },
        hint: wide ? envelope.top + height + 26 : H - 54,
        card: {
            origin,
            scale,
            cut: {
                left: W / 2 - halfWidth,
                right: W / 2 - halfWidth,
                top: Math.max(0, origin - halfHeight),
                bottom: Math.max(0, H - origin - halfHeight),
            },
            radius: 8 / scale,
            border: 11 / scale,
            rest,
            out: rest - height * shape.rise,
        },
    };
}

// The card with its middle at `middle` on the screen.
export const cardAt = ({ origin, scale }: EnvelopeLayout['card'], middle: number) => `translateY(${middle - origin}px) scale(${scale})`;

export function cardCut({ cut, radius }: EnvelopeLayout['card']): string {
    return `inset(${cut.top}px ${cut.right}px ${cut.bottom}px ${cut.left}px round ${radius}px)`;
}

const FULL = 'translateY(0px) scale(1)';
const WHOLE = 'inset(0px 0px 0px 0px round 0px)';

// The seal and the flap, then the card slides out, then it grows into the invitation while the envelope drops away. The
// flap is two parts, one after the other, so nothing relies on a browser hiding the back of a turned part.
export function envelopeTimeline({ wide, screen, envelope, flap, card }: EnvelopeLayout): Timeline {
    const slides = wide ? 980 : 760;
    const grows = slides + 780;
    const inside = cardAt(card, card.rest);
    const out = cardAt(card, card.out);
    return {
        moves: [
            ...START_MOVES,
            {
                part: 'flapFront',
                frames: [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(90deg)' }],
                duration: 480,
                delay: 240,
                easing: 'cubic-bezier(.5,0,.85,.6)',
            },
            {
                part: 'flapBack',
                frames: [
                    { transform: 'rotateX(-90deg)', opacity: 1 },
                    { transform: 'rotateX(0deg)', opacity: 1 },
                ],
                duration: 480,
                delay: 720,
                easing: 'cubic-bezier(.15,.5,.4,1)',
            },
            { part: 'slides', frames: [{ transform: inside }, { transform: out }], duration: 820, delay: slides, easing: EASE_MOVE },
            {
                part: 'drops',
                frames: [{ transform: 'translateY(0px)' }, { transform: `translateY(${screen.height - envelope.top + flap}px)` }],
                duration: 900,
                delay: grows,
                easing: 'cubic-bezier(.6,0,.6,1)',
            },
            { part: 'border', frames: [{ opacity: 0.45 }, { opacity: 0 }], duration: 320, delay: grows + 40, easing: 'ease-out' },
            {
                part: 'shadow',
                frames: [
                    { transform: out, opacity: 1 },
                    { transform: FULL, opacity: 0 },
                ],
                duration: 900,
                delay: grows + 40,
                easing: EASE_MOVE,
            },
            {
                part: 'card',
                frames: [
                    { transform: out, clipPath: cardCut(card) },
                    { transform: FULL, clipPath: WHOLE },
                ],
                duration: 900,
                delay: grows + 40,
                easing: EASE_MOVE,
            },
        ],
        fade: { delay: grows + 940, duration: 260 },
    };
}
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/openings/timeline.test.ts lib/openings/envelope.test.ts`
Expected: PASS, 13 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/openings/__fixtures__/animations.ts lib/openings/timeline.test.ts lib/openings/envelope.test.ts lib/openings/timeline.ts lib/openings/envelope.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/openings/__fixtures__/animations.ts lib/openings/timeline.test.ts lib/openings/envelope.test.ts lib/openings/timeline.ts lib/openings/envelope.ts
git commit -m "KAN-349: The envelope's movement" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 7: The envelope, drawn

The drawing itself, checked by looking at it: stories closed, at fixed moments midway, and finished. `OpeningStage` puts any opening on the whole screen for a story. The wording is the approved copy; change none of it.

**Files:**
- Modify: `messages/en.json`
- Modify: `messages/el.json`
- Create: `hooks/useWindowSize.ts`
- Create: `hooks/useOpeningTimeline.ts`
- Create: `components/openings/openings.css`
- Create: `components/openings/parts/Mark.tsx`
- Create: `components/openings/parts/WaxSeal.tsx`
- Create: `components/openings/parts/OpeningTitle.tsx`
- Create: `components/openings/parts/OpeningHint.tsx`
- Create: `components/openings/parts/InvitationCopy.tsx`
- Create: `components/openings/parts/EnvelopeParts.tsx`
- Create: `components/openings/EnvelopeOpening.tsx`
- Create: `components/openings/__fixtures__/OpeningStage.tsx`
- Create: `components/openings/EnvelopeOpening.stories.tsx`

- [ ] **Step 1: Write the code**

Change `messages/en.json`:

```diff
--- a/messages/en.json
+++ b/messages/en.json
@@ -6910,6 +6910,15 @@
             "feed": "Photos and posts"
         }
     },
+    "InvitationOpening": {
+        "open": "Open invitation",
+        "hint": "Tap to open",
+        "skip": "Skip",
+        "again": "Watch the opening again",
+        "names": {
+            "envelope": "Envelope"
+        }
+    },
     "FeedModuleBlocks": {
         "galleryUpload": "Upload photos",
         "galleryUploadFirst": "Upload the first",
```

Change `messages/el.json`:

```diff
--- a/messages/el.json
+++ b/messages/el.json
@@ -7039,6 +7039,15 @@
             "feed": "Φωτογραφίες και αναρτήσεις"
         }
     },
+    "InvitationOpening": {
+        "open": "Άνοιγμα πρόσκλησης",
+        "hint": "Πατήστε για να ανοίξετε",
+        "skip": "Παράλειψη",
+        "again": "Ξανά το άνοιγμα",
+        "names": {
+            "envelope": "Φάκελος"
+        }
+    },
     "FeedModuleBlocks": {
         "galleryUpload": "Ανεβάστε φωτογραφίες",
         "galleryUploadFirst": "Ανεβάστε την πρώτη",
```

Create `hooks/useWindowSize.ts`:

```ts
'use client';

import { useSyncExternalStore } from 'react';

import type { Size } from '@/lib/openings/opening';

let last: Size = { width: 0, height: 0 };

function subscribe(listener: () => void): () => void {
    window.addEventListener('resize', listener);
    return () => window.removeEventListener('resize', listener);
}

// The same object until it changes.
function read(): Size {
    const { innerWidth: width, innerHeight: height } = window;
    if (last.width !== width || last.height !== height) last = { width, height };
    return last;
}

const SERVER: Size = { width: 390, height: 844 };
const readServer = () => SERVER;

export function useWindowSize(): Size {
    return useSyncExternalStore(subscribe, read, readServer);
}
```

Create `hooks/useOpeningTimeline.ts`:

```ts
'use client';

import { useEffectEvent, useLayoutEffect, useRef } from 'react';

import type { OpeningProps } from '@/lib/openings/opening';
import { holdTimeline, playTimeline, type Timeline } from '@/lib/openings/timeline';

// Plays an opening's movement on its root, once the guest has tapped. The size and the tap never change while it plays
// (OpeningOverlay holds them), so it starts once.
export function useOpeningTimeline({ tap, at, onEnd }: Pick<OpeningProps, 'tap' | 'at' | 'onEnd'>, timeline: () => Timeline) {
    const ref = useRef<HTMLDivElement>(null);
    const start = useEffectEvent((root: HTMLElement) => {
        if (at === undefined) return playTimeline(root, timeline(), onEnd);
        holdTimeline(root, timeline(), at);
        return undefined;
    });
    const opening = tap !== null;

    useLayoutEffect(() => {
        if (opening && ref.current) return start(ref.current);
    }, [opening]);

    return ref;
}
```

Create `components/openings/openings.css`:

```css
/* The openings an invitation arrives in. What moves after the tap is in lib/openings; here is how an opening arrives and
 * waits. With reduced motion it does neither. */

.opening-picture svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
}

.opening-press {
    transition: transform 160ms ease-out;
}

.opening-root:has([data-opening-tap]:active) .opening-press {
    transform: scale(0.985);
}

@media (prefers-reduced-motion: no-preference) {
    .opening-arrives {
        animation: opening-arrives 800ms cubic-bezier(0.23, 1, 0.32, 1) both;
    }

    .opening-beats {
        animation: opening-beats 3.2s ease-in-out 1.4s infinite;
    }
}

@keyframes opening-arrives {
    from {
        opacity: 0;
        transform: translateY(18px);
    }
}

@keyframes opening-beats {
    0%,
    24%,
    100% {
        transform: scale(1);
    }

    12% {
        transform: scale(1.05);
    }
}
```

Create `components/openings/parts/Mark.tsx`:

```tsx
import type { SealMark } from '@/lib/openings/openingNames';

const HEART = 'M50 67C36 57 32 50 34 43c2-7 12-8 16 0 4-8 14-7 16 0 2 7-2 14-16 24Z';
const STAR = 'M50 33 54.7 43.5 66.2 44.7 57.6 52.5 60 63.8 50 58 40 63.8 42.4 52.5 33.8 44.7 45.3 43.5Z';

type MarkProps = { mark: SealMark; font: string; fill: string; x?: number; y?: number };

// The couple's initials, a heart or a star, in the middle of a 100 by 100 drawing.
export function Mark({ mark, font, fill, x = 0, y = 0 }: MarkProps) {
    if (mark.kind !== 'initials') return <path transform={`translate(${x} ${y})`} d={mark.kind === 'heart' ? HEART : STAR} fill={fill} />;
    return (
        <text x={50 + x} y={59 + y} textAnchor="middle" fontSize={26} fill={fill} style={{ fontFamily: font }}>
            {mark.first}&amp;{mark.second}
        </text>
    );
}
```

Create `components/openings/parts/WaxSeal.tsx`:

```tsx
import { useId } from 'react';

import { Mark } from '@/components/openings/parts/Mark';
import { mixColors } from '@/lib/contrast';
import type { OpeningLook } from '@/lib/openings/openingLook';
import type { SealMark } from '@/lib/openings/openingNames';

// The wax's uneven edge: a circle through these radii.
const RADII = [46, 48, 45, 47.5, 49, 46, 44.5, 48, 47, 45.5, 48.5, 46.5];

function waxEdge(): string {
    const points = RADII.map((radius, index) => {
        const angle = (index / RADII.length) * Math.PI * 2;
        return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)];
    });
    const at = (index: number) => points[(index + points.length) % points.length];
    const middle = (index: number) => [0, 1].map((axis) => ((at(index)[axis] + at(index + 1)[axis]) / 2).toFixed(1)).join(' ');
    const curves = points.map(([x, y], index) => `Q${x.toFixed(1)} ${y.toFixed(1)} ${middle(index)}`);
    return `M${middle(-1)}${curves.join('')}Z`;
}

const WAX = waxEdge();

type WaxSealProps = { look: OpeningLook; mark: SealMark; size: number; left: string; top: string };

// The seal, with its middle at left and top. It beats while it waits for a tap.
export function WaxSeal({ look, mark, size, left, top }: WaxSealProps) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const wax = look.seal;
    const light = mixColors(wax, '#FFFFFF', 0.42);
    const shade = mixColors(wax, '#1D0D05', 0.42);

    return (
        <div data-part="seal" className="opening-picture absolute -translate-1/2" style={{ left, top, width: size, height: size }}>
            <div className="opening-beats size-full">
                <svg viewBox="0 0 100 100">
                    <defs>
                        <radialGradient id={`${id}wax`} cx=".34" cy=".28" r=".85">
                            <stop stopColor={light} />
                            <stop offset=".45" stopColor={wax} />
                            <stop offset="1" stopColor={shade} />
                        </radialGradient>
                        <radialGradient id={`${id}face`} cx=".68" cy=".74" r=".9">
                            <stop stopColor={mixColors(wax, '#FFFFFF', 0.2)} />
                            <stop offset=".6" stopColor={wax} />
                            <stop offset="1" stopColor={mixColors(wax, '#1D0D05', 0.25)} />
                        </radialGradient>
                    </defs>
                    {/* Shadow, wax and the pressed face */}
                    <path d={WAX} transform="translate(1.5 4)" opacity=".2" />
                    <path d={WAX} fill={`url(#${id}wax)`} />
                    <circle cx="50" cy="50" r="34" fill={`url(#${id}face)`} />
                    <path d="M50 16a34 34 0 0 0-34 34" fill="none" stroke={shade} strokeOpacity=".7" strokeWidth="1.6" />
                    <path d="M50 84a34 34 0 0 0 34-34" fill="none" stroke={light} strokeWidth="1.6" />
                    {/* Initials, heart or star, pressed into it */}
                    <Mark mark={mark} font={look.titleFont} fill={shade} x={0.9} y={1.2} />
                    <Mark mark={mark} font={look.titleFont} fill={mixColors(wax, '#FFFFFF', 0.72)} />
                </svg>
            </div>
        </div>
    );
}
```

Create `components/openings/parts/OpeningTitle.tsx`:

```tsx
import type { CSSProperties } from 'react';

import type { Size } from '@/lib/openings/opening';
import { titleLines } from '@/lib/openings/openingNames';
import { TITLE_LINE, titleSize } from '@/lib/openings/titleSize';
import { cn } from '@/lib/utils';

type OpeningTitleProps = {
    title: string;
    // A couple's names one over the other.
    stacked: boolean;
    // The size it has when it fits the box.
    size: number;
    box: Size;
    font: string;
    className?: string;
    style?: CSSProperties;
};

// The event's title in the theme's title font, as big as its place allows.
export function OpeningTitle({ title, stacked, size, box, font, className, style }: OpeningTitleProps) {
    const lines = titleLines(title, stacked);

    return (
        <div
            className={cn('text-center wrap-anywhere', className)}
            style={{ fontFamily: font, fontSize: titleSize(lines, size, box), lineHeight: TITLE_LINE, ...style }}
        >
            {lines.map((line, index) => (
                // The "&" between two names is smaller.
                <span key={index} className={cn('block', lines.length === 3 && index === 1 && 'text-[0.7em]')}>
                    {line}
                </span>
            ))}
        </div>
    );
}
```

Create `components/openings/parts/OpeningHint.tsx`:

```tsx
import type { OpeningLook } from '@/lib/openings/openingLook';
import { cn } from '@/lib/utils';

type OpeningHintProps = { look: OpeningLook; top: number; children: string | null; className?: string };

// "Tap to open", on the opening's own paper so it reads on any background.
export function OpeningHint({ look, top, children, className }: OpeningHintProps) {
    if (!children) return null;
    return (
        <div data-part="hint" className="absolute inset-x-0 flex justify-center px-4" style={{ top }}>
            <p className={cn('rounded-full px-3.5 py-1 text-center text-base/snug', className)} style={{ background: look.paper, color: look.ink }}>
                {children}
            </p>
        </div>
    );
}
```

Create `components/openings/parts/InvitationCopy.tsx`:

```tsx
import { OpeningTitle } from '@/components/openings/parts/OpeningTitle';
import { isWide, type OpeningWords, type Size } from '@/lib/openings/opening';
import { type OpeningLook, topStyle } from '@/lib/openings/openingLook';

type InvitationCopyProps = Pick<OpeningWords, 'title' | 'date'> & {
    look: OpeningLook;
    size: Size;
    // The middle of the title and the date, down the screen.
    middle: number;
};

// A light copy of the invitation's top: the theme's background, the title and the date. The envelope's card is one.
export function InvitationCopy({ look, size, middle, title, date }: InvitationCopyProps) {
    const box = { width: size.width - 40, height: size.height * 0.4 };

    return (
        <div className="absolute inset-0 overflow-hidden" style={topStyle(look, isWide(size))}>
            <div className="absolute inset-x-5 flex -translate-y-1/2 flex-col items-center gap-5" style={{ top: middle, color: look.text }}>
                <OpeningTitle title={title} stacked size={54} box={box} font={look.titleFont} />
                {date && (
                    <p className="text-center text-xl/tight tracking-wide" style={{ fontFamily: look.bodyFont }}>
                        {date}
                    </p>
                )}
            </div>
        </div>
    );
}
```

Create `components/openings/parts/EnvelopeParts.tsx`:

```tsx
import { useId } from 'react';

import { mixColors } from '@/lib/contrast';
import type { EnvelopeLayout } from '@/lib/openings/envelope';
import { liningOf, type OpeningLook } from '@/lib/openings/openingLook';

// The envelope's paper, in the theme's colours. A designer's own envelope later has the same four pieces.
type PieceProps = { look: OpeningLook; layout: EnvelopeLayout };

type Point = readonly [number, number];
const point = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const between = (from: Point, to: Point, amount: number): Point => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount];

const useSvgId = () => useId().replace(/[^a-zA-Z0-9_-]/g, '');

// The inside: the back with its lining.
export function EnvelopeBack({ look, layout }: PieceProps) {
    const id = useSvgId();
    const { width, height } = layout.envelope;
    const edge = Math.min(9, width * 0.025);
    const lining = liningOf(look, layout.wide);
    const inner = { x: edge, y: edge, width: width - 2 * edge, height: height - 2 * edge, rx: 3 };

    return (
        <svg viewBox={`0 0 ${width} ${height}`}>
            <defs>
                <clipPath id={`${id}lining`}>
                    <rect {...inner} />
                </clipPath>
                <linearGradient id={`${id}shade`} x2="0" y2="1">
                    <stop stopColor={look.dark} stopOpacity=".34" />
                    <stop offset=".45" stopColor={look.dark} stopOpacity=".06" />
                </linearGradient>
            </defs>
            <rect width={width} height={height} rx="7" fill={look.side} />
            {lining ? (
                <image href={lining} width={width} height={height} preserveAspectRatio="xMidYMin slice" clipPath={`url(#${id}lining)`} />
            ) : (
                <rect {...inner} fill={look.low} />
            )}
            <rect width={width} height={height} rx="7" fill={`url(#${id}shade)`} />
        </svg>
    );
}

// The front: the pocket the card slides out of, with the open V at its top.
export function EnvelopePocket({ look, layout }: PieceProps) {
    const id = useSvgId();
    const { width: w, height: h } = layout.envelope;
    const { dip, apex } = layout;
    const tip: Point = [w / 2, apex];
    const fold = `M0 ${h}L${point(between([0, h], tip, 0.9))}Q${point(tip)} ${point(between([w, h], tip, 0.9))}L${w} ${h}Z`;
    const inShade = mixColors(look.side, look.dark, 0.13);

    return (
        <svg viewBox={`0 0 ${w} ${h}`}>
            <defs>
                <clipPath id={`${id}shape`}>
                    <path d={`M0 0H${w}V${h - 7}Q${w} ${h} ${w - 7} ${h}H7Q0 ${h} 0 ${h - 7}Z`} />
                </clipPath>
                <linearGradient id={`${id}left`}>
                    <stop stopColor={look.paper} />
                    <stop offset="1" stopColor={inShade} />
                </linearGradient>
                <linearGradient id={`${id}right`} x1="1" x2="0">
                    <stop stopColor={look.paper} />
                    <stop offset="1" stopColor={inShade} />
                </linearGradient>
                <linearGradient id={`${id}fold`} x2="0" y2="1">
                    <stop stopColor={look.low} />
                    <stop offset="1" stopColor={mixColors(look.paper, look.side, 0.6)} />
                </linearGradient>
            </defs>
            <g clipPath={`url(#${id}shape)`}>
                {/* Side folds */}
                <path d={`M0 0L${w / 2 + 0.6} ${dip}V${h}H0Z`} fill={`url(#${id}left)`} />
                <path d={`M${w} 0L${w / 2 - 0.6} ${dip}V${h}H${w}Z`} fill={`url(#${id}right)`} />
                <path d={`M0 0L${w / 2} ${dip}L${w} 0`} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" />
                {/* Lower fold and its soft shadow */}
                {[9, 5, 2.5].map((width) => (
                    <path key={width} d={fold} fill="none" stroke={look.dark} strokeOpacity=".07" strokeWidth={width} />
                ))}
                <path d={fold} fill={`url(#${id}fold)`} stroke="#fff" strokeOpacity=".75" strokeWidth="1" />
            </g>
        </svg>
    );
}

// The flap: closed and pointing down, or open and pointing up with its lining showing.
export function EnvelopeFlap({ look, layout, open = false }: PieceProps & { open?: boolean }) {
    const id = useSvgId();
    const w = layout.envelope.width;
    const f = layout.flap;
    const [fold, end] = open ? [f, 0] : [0, f];
    const tip: Point = [w / 2, end];
    const shape = `M0 ${fold}L${point(between([0, fold], tip, 0.88))}Q${point(tip)} ${point(between([w, fold], tip, 0.88))}L${w} ${fold}Z`;
    const lining = open ? liningOf(look, layout.wide) : null;

    return (
        <svg viewBox={`0 0 ${w} ${f}`}>
            <defs>
                <clipPath id={`${id}shape`}>
                    <path d={shape} />
                </clipPath>
                <linearGradient id={`${id}paper`} x2="0" y2="1">
                    <stop stopColor={open ? look.paper : mixColors(look.paper, look.side, 0.7)} />
                    <stop offset="1" stopColor={open ? look.side : look.low} />
                </linearGradient>
                <linearGradient id={`${id}shade`} x2="0" y2="1">
                    <stop offset=".55" stopOpacity="0" />
                    <stop offset="1" stopOpacity=".2" />
                </linearGradient>
            </defs>
            {/* Its shadow on the envelope */}
            {!open &&
                [13, 8, 4].map((width, index) => (
                    <path
                        key={width}
                        d={shape}
                        transform={`translate(0 ${4 - index})`}
                        fill="none"
                        stroke={look.dark}
                        strokeOpacity=".08"
                        strokeWidth={width}
                        strokeLinejoin="round"
                    />
                ))}
            <path d={shape} fill={`url(#${id}paper)`} stroke="#fff" strokeOpacity=".8" strokeWidth="1" />
            {/* Lining */}
            {open && (
                <g transform={`translate(${w * 0.035} ${f * 0.07}) scale(.93)`}>
                    <g clipPath={`url(#${id}shape)`}>
                        {lining ? (
                            <image href={lining} width={w} height={Math.max(f, w * 0.6)} preserveAspectRatio="xMidYMid slice" />
                        ) : (
                            <rect width={w} height={f} fill={look.low} />
                        )}
                        <rect width={w} height={f} fill={`url(#${id}shade)`} />
                    </g>
                </g>
            )}
        </svg>
    );
}
```

Create `components/openings/EnvelopeOpening.tsx`:

```tsx
'use client';

import { useMemo } from 'react';

import { EnvelopeBack, EnvelopeFlap, EnvelopePocket } from '@/components/openings/parts/EnvelopeParts';
import { InvitationCopy } from '@/components/openings/parts/InvitationCopy';
import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { OpeningTitle } from '@/components/openings/parts/OpeningTitle';
import { WaxSeal } from '@/components/openings/parts/WaxSeal';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { cardAt, cardCut, envelopeLayout, envelopeTimeline } from '@/lib/openings/envelope';
import type { OpeningProps } from '@/lib/openings/opening';
import { pageStyle } from '@/lib/openings/openingLook';

// An envelope with a wax seal. Its flap opens, a card slides out and grows into the invitation. The parts' order here is
// how they stand: the inside, the open flap, the card, the pocket over the card, then the closed flap with the seal.
export function EnvelopeOpening({ look, title, mark, date, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => envelopeLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, () => envelopeTimeline(layout));
    const { wide, envelope, flap, seal, title: name, card } = layout;
    const inside = cardAt(card, card.rest);
    const { cut, radius, border } = card;
    const shade = wide ? `0 22px 40px -14px ${look.dark}88, 0 4px 10px ${look.dark}33` : undefined;

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* The page it lies on */}
            <div className="absolute inset-0" style={pageStyle(look, wide)} />

            <div className="opening-press absolute inset-0">
                <div className={hint ? 'opening-arrives absolute inset-0' : 'absolute inset-0'}>
                    {/* Inside and lining */}
                    <div data-part="drops" className="opening-picture absolute" style={{ ...envelope, borderRadius: 7, boxShadow: shade }}>
                        <EnvelopeBack look={look} layout={layout} />
                    </div>

                    {/* Flap, open: folded away until its turn */}
                    <div
                        data-part="drops"
                        className="absolute"
                        style={{ ...envelope, top: envelope.top - flap + 1, height: flap, perspective: 1500, perspectiveOrigin: '50% 100%' }}
                    >
                        <div
                            data-part="flapBack"
                            className="opening-picture absolute inset-0 origin-bottom opacity-0"
                            style={{ transform: 'rotateX(-90deg)' }}
                        >
                            <EnvelopeFlap look={look} layout={layout} open />
                        </div>
                    </div>

                    {/* Card and its shadow: the invitation's own top, made small and cut to a card */}
                    <div
                        data-part="slides shadow"
                        className="absolute"
                        style={{
                            ...cut,
                            borderRadius: radius,
                            boxShadow: `0 ${10 / card.scale}px ${26 / card.scale}px ${-4 / card.scale}px ${look.dark}99, 0 0 ${3 / card.scale}px ${look.dark}55`,
                            transformOrigin: `50% ${card.origin - cut.top}px`,
                            transform: inside,
                        }}
                    />
                    <div
                        data-part="slides card"
                        className="absolute inset-0"
                        style={{ transformOrigin: `50% ${card.origin}px`, transform: inside, clipPath: cardCut(card) }}
                    >
                        <InvitationCopy look={look} size={size} middle={card.origin} title={title} date={date} />
                        <div
                            data-part="border"
                            className="absolute border opacity-45"
                            style={{
                                left: cut.left + border,
                                right: cut.right + border,
                                top: cut.top + border,
                                bottom: cut.bottom + border,
                                borderColor: look.line,
                            }}
                        />
                    </div>

                    {/* Pocket, with the title on it */}
                    <div data-part="drops" className="opening-picture absolute" style={envelope}>
                        <EnvelopePocket look={look} layout={layout} />
                        <OpeningTitle
                            title={title}
                            stacked
                            size={name.size}
                            box={name}
                            font={look.titleFont}
                            className="absolute inset-x-[6%] -translate-y-1/2"
                            style={{ top: name.top, color: look.ink }}
                        />
                    </div>

                    {/* Flap, closed, with the seal */}
                    <div data-part="drops" className="absolute" style={{ ...envelope, height: flap, perspective: 1500, perspectiveOrigin: '50% 0' }}>
                        <div data-part="flapFront" className="opening-picture absolute inset-0 origin-top">
                            <EnvelopeFlap look={look} layout={layout} />
                            <WaxSeal look={look} mark={mark} size={seal.size} left="50%" top={`${seal.top}px`} />
                        </div>
                    </div>
                </div>

                {/* Tap to open */}
                <OpeningHint look={look} top={layout.hint} className={wide ? 'shadow-sm' : undefined}>
                    {hint}
                </OpeningHint>
            </div>
        </div>
    );
}
```

Create `components/openings/__fixtures__/OpeningStage.tsx`:

```tsx
import '@/components/openings/openings.css';

import { useLocale, useTranslations } from 'next-intl';

import { stagingSlot, stagingThemeMedia, WEDDING_001_THEME } from '@/.storybook/stagingThemes';
import { InvitationCopy } from '@/components/openings/parts/InvitationCopy';
import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';
import { useWindowSize } from '@/hooks/useWindowSize';
import { DEFAULT_LOOKS } from '@/lib/defaultLook';
import { feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { INVITATION_SCHEMA_VERSION, type InvitationDocument } from '@/lib/invitation/document';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import { buildRenderContext } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';
import type { OpeningComponent } from '@/lib/openings/opening';
import { type OpeningLook, openingLook } from '@/lib/openings/openingLook';
import { openingWords } from '@/lib/openings/openingWords';

type DefaultLookName = keyof typeof DEFAULT_LOOKS;

const documentOf = (themeId: string): InvitationDocument => ({ schemaVersion: INVITATION_SCHEMA_VERSION, themeId, overrides: {}, sections: [] });

// The look of an invitation on a theme, for stories.
function themeLook(theme: ThemeDesign, tone: PhotoTone): OpeningLook {
    const document = documentOf('theme-1');
    const ctx = buildRenderContext(document, theme, stagingThemeMedia);
    return openingLook({ ctx, backdrop: feedPageBackdrop(document, theme, stagingThemeMedia, tone), pageBackground: null, defaultLook: null });
}

// A light painted theme, and a dark one. How light each picture is, as the backend measures it.
export const PAINTED_LOOK = themeLook(WEDDING_001_THEME, { mean: 0.76, dark: 0.68, light: 0.84 });
export const DARK_LOOK = themeLook(
    {
        ...WEDDING_001_THEME,
        colors: { text: '#6b6333', primary: '#a6845e', secondary: '#2F2B2D', buttonBg: '#a98f6a' },
        backgrounds: { ...WEDDING_001_THEME.backgrounds, top: stagingSlot('wedding-005-top'), content: stagingSlot('wedding-005-content') },
    },
    { mean: 0.12, dark: 0.11, light: 0.15 },
);

// The look of an event that has no theme yet.
export function defaultLook(name: DefaultLookName): OpeningLook {
    const look = DEFAULT_LOOKS[name];
    return openingLook({
        ctx: buildRenderContext(documentOf('wall'), look.theme, stagingThemeMedia),
        backdrop: null,
        pageBackground: null,
        defaultLook: look,
    });
}

export type OpeningStageProps = {
    Component: OpeningComponent;
    look: OpeningLook;
    title?: string;
    eventType?: 'WEDDING' | 'BAPTISM' | 'BIRTHDAY';
    // The moment of the movement to stop at, in milliseconds; closed without one.
    at?: number;
    // Where the guest tapped, as parts of the screen.
    tap?: { x: number; y: number };
    onEnd: () => void;
};

const MIDDLE = { x: 0.5, y: 0.5 };

// An opening by itself on the whole screen, closed or stopped at one moment.
export function OpeningStage({ Component, look, title = 'Μαρία & Γιώργος', eventType = 'WEDDING', at, tap = MIDDLE, onEnd }: OpeningStageProps) {
    const t = useTranslations('InvitationOpening');
    const locale = useLocale();
    const size = useWindowSize();
    const event = { title, eventType, schedule: { startAt: '2027-08-29T15:00:00Z', timezone: 'Europe/Athens' }, sessions: [] };
    const words = openingWords(event as unknown as Parameters<typeof openingWords>[0], locale);

    return (
        <div className={`opening-root fixed inset-0 overflow-hidden ${INVITATION_FONT_CLASSES}`}>
            {/* The invitation it opens onto */}
            <InvitationCopy look={look} size={size} middle={Math.round(size.height * 0.44)} title={words.title} date={words.date} />
            <Component
                key={`${size.width}x${size.height}`}
                {...words}
                look={look}
                size={size}
                hint={t('hint')}
                tap={at === undefined ? null : { x: tap.x * size.width, y: tap.y * size.height }}
                at={at}
                onEnd={onEnd}
            />
        </div>
    );
}
```

Create `components/openings/EnvelopeOpening.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { EnvelopeOpening } from '@/components/openings/EnvelopeOpening';

const meta = {
    title: 'Feed/Openings/Envelope',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: EnvelopeOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The card on its way out of the pocket, the flap standing open behind it.
export const CardComesOut: Story = { args: { at: 1250 } };

// The card growing into the invitation while the envelope drops away.
export const CardGrows: Story = { args: { at: 2150 } };

// How it ends: the card is the invitation's own top.
export const Finished: Story = { args: { at: 5000 } };

// Dark pictures and a title too long for the full size.
export const DarkThemeLongTitle: Story = {
    args: {
        look: DARK_LOOK,
        title: 'Κωνσταντίνος-Παναγιώτης & Αλεξάνδρα',
    },
};

// No theme: the app's own look, and a heart instead of initials.
export const NoThemeHeart: Story = { args: { look: defaultLook('baptism'), title: 'Η βάπτιση της Νεφέλης', eventType: 'BAPTISM' } };
```

- [ ] **Step 2: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint hooks/useWindowSize.ts hooks/useOpeningTimeline.ts components/openings/parts/Mark.tsx components/openings/parts/WaxSeal.tsx components/openings/parts/OpeningTitle.tsx components/openings/parts/OpeningHint.tsx components/openings/parts/InvitationCopy.tsx components/openings/parts/EnvelopeParts.tsx components/openings/EnvelopeOpening.tsx components/openings/__fixtures__/OpeningStage.tsx components/openings/EnvelopeOpening.stories.tsx`
Expected: no output from either.

- [ ] **Step 3: Look at it**

Run `npx storybook dev -p 6107 --ci --no-open` and open Feed/Openings/Envelope at 375 and 1280 px, in Greek and English.
Expected: the seal sits on the flap's point, the names clear the seal, the card slides out from behind the front, and the grown card matches the page behind it. On a computer the envelope is upright on the theme's background.
Stop Storybook afterwards.

- [ ] **Step 4: Commit**

```bash
git add messages/en.json messages/el.json hooks/useWindowSize.ts hooks/useOpeningTimeline.ts components/openings/openings.css components/openings/parts/Mark.tsx components/openings/parts/WaxSeal.tsx components/openings/parts/OpeningTitle.tsx components/openings/parts/OpeningHint.tsx components/openings/parts/InvitationCopy.tsx components/openings/parts/EnvelopeParts.tsx components/openings/EnvelopeOpening.tsx components/openings/__fixtures__/OpeningStage.tsx components/openings/EnvelopeOpening.stories.tsx
git commit -m "KAN-349: The envelope, drawn in the theme" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 8: Deciding, loading and playing it

The hook both guest pages use. The registry loads an opening only for an event that has it. One that is not ready within 2 seconds, or fails, is left out and not marked as seen.

**Files:**
- Test: `hooks/useInvitationOpening.test.tsx`
- Create: `lib/openings/loadPicture.ts`
- Create: `lib/openings/registry.ts`
- Create: `hooks/useReadyOpening.ts`
- Modify: `hooks/usePostModal.ts`
- Create: `hooks/useInvitationOpening.ts`

- [ ] **Step 1: Write the failing tests**

Create `hooks/useInvitationOpening.test.tsx`:

```tsx
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OPENING_WAIT_MS, useInvitationOpening } from '@/hooks/useInvitationOpening';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import { loadPicture } from '@/lib/openings/loadPicture';
import { OPENING_SINCE } from '@/lib/openings/openings';
import { openingSeen } from '@/lib/openings/seenStore';

const page = vi.hoisted(() => ({ search: '', demo: false }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(page.search) }));
vi.mock('@/hooks/useIsDemoRoute', () => ({ useIsDemoRoute: () => page.demo }));
vi.mock('@/lib/openings/registry', () => ({ OPENINGS: { envelope: () => Promise.resolve(() => null) } }));
vi.mock('@/lib/openings/loadPicture', () => ({ loadPicture: vi.fn(() => Promise.resolve()) }));

const ctx = buildRenderContext(
    { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] },
    SAMPLE_THEME,
    (id) => `/${id}.webp`,
);

type Input = Parameters<typeof useInvitationOpening>[0];
const TOP: Input['top'] = { opening: null, ctx, backdrop: null, pageBackground: null, defaultLook: null };
const eventCreated = (createdAt: string, startAt: string | null = null) =>
    ({ id: 'e-1', createdAt, schedule: { startAt, timezone: 'Europe/Athens' }, sessions: [] }) as unknown as Input['event'];
const GUEST: Input = { event: eventCreated(OPENING_SINCE), top: TOP, invitation: true, isHost: false, settled: true };

const open = (changes: Partial<Input> = {}) => renderHook((props: Input) => useInvitationOpening(props), { initialProps: { ...GUEST, ...changes } });

beforeEach(() => {
    page.search = '';
    page.demo = false;
    vi.mocked(loadPicture).mockImplementation(() => Promise.resolve());
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    window.localStorage.clear();
});

describe('useInvitationOpening', () => {
    it('plays once for a guest, and stays up after the tap marks it seen', async () => {
        const { result } = open();
        expect(result.current.waiting).toBe(true);
        await waitFor(() => expect(result.current.shown?.id).toBe('envelope'));
        expect(result.current).toMatchObject({ waiting: false, arriving: true });

        act(() => result.current.markSeen());
        expect(openingSeen('e-1')).toBe(true);
        expect(result.current.shown).not.toBeNull();

        act(() => result.current.end());
        expect(result.current).toMatchObject({ shown: null, waiting: false, arriving: false });
    });

    it('stays away the next time, and plays again on request', async () => {
        window.localStorage.setItem('storywall.openingSeen.e-1', '1');
        const { result } = open();
        expect(result.current).toMatchObject({ shown: null, waiting: false, arriving: false });

        act(() => result.current.playAgain?.());
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        // The page stays as it is underneath.
        expect(result.current).toMatchObject({ waiting: false, arriving: false });
    });

    it('waits for the role, then leaves a host alone but lets them watch it', async () => {
        const { result, rerender } = open({ settled: false });
        expect(result.current.waiting).toBe(true);
        rerender({ ...GUEST, isHost: true });
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        act(() => result.current.playAgain?.());
        await waitFor(() => expect(result.current.shown).not.toBeNull());
    });

    it.each<[string, Partial<Input>]>([
        ['on an older event', { event: eventCreated('2026-05-01T09:00:00Z') }],
        ['when the host wants none', { top: { ...TOP, opening: 'none' } }],
        ['on Social Feed', { invitation: false }],
    ])('has nothing to show %s', (_when, changes) => {
        const { result } = open(changes);
        expect(result.current).toMatchObject({ waiting: false, shown: null, playAgain: null });
    });

    it('keeps the button after the event day, without playing by itself', () => {
        const { result } = open({ event: eventCreated(OPENING_SINCE, '2020-01-01T10:00:00Z') });
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        expect(result.current.playAgain).not.toBeNull();
    });

    it.each(['?section=rsvp', '?post=p-1'])('goes straight to what a link points at: %s', (search) => {
        page.search = search;
        const { result, rerender } = open();
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        // The page takes ?section= out of its address right away.
        page.search = '';
        rerender(GUEST);
        expect(result.current).toMatchObject({ waiting: false, shown: null });
        expect(openingSeen('e-1')).toBe(false);
    });

    it('is off in the demo unless its layout asks for one', async () => {
        page.demo = true;
        expect(open().result.current.playAgain).toBeNull();
        const { result } = open({ top: { ...TOP, opening: 'envelope' } });
        await waitFor(() => expect(result.current.shown?.id).toBe('envelope'));
    });

    it("is remembered by the event's real id on the signed-out page", async () => {
        const { result } = open({ seenId: 'real-1' });
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        act(() => result.current.markSeen());
        expect(openingSeen('real-1')).toBe(true);
        expect(openingSeen('e-1')).toBe(false);
    });

    it('is left out, not marked seen, when its pictures are too slow', async () => {
        vi.useFakeTimers();
        vi.mocked(loadPicture).mockImplementation(() => new Promise(() => undefined));
        const { result } = open();
        await act(() => vi.advanceTimersByTimeAsync(OPENING_WAIT_MS - 1));
        expect(result.current.waiting).toBe(true);
        await act(() => vi.advanceTimersByTimeAsync(1));
        expect(result.current).toMatchObject({ waiting: false, arriving: false, shown: null });
        expect(openingSeen('e-1')).toBe(false);
    });

    it('is left out when a picture does not load', async () => {
        vi.mocked(loadPicture).mockImplementation(() => Promise.reject(new Error('404')));
        const { result } = open();
        await waitFor(() => expect(result.current.waiting).toBe(false));
        expect(result.current.shown).toBeNull();
        expect(openingSeen('e-1')).toBe(false);
    });

    it('gives the focus to the invitation at the end', async () => {
        const { result } = open();
        await waitFor(() => expect(result.current.shown).not.toBeNull());
        const invitation = document.createElement('div');
        invitation.tabIndex = -1;
        document.body.append(invitation);
        result.current.pageRef.current = invitation;
        act(() => result.current.end());
        await waitFor(() => expect(document.activeElement).toBe(invitation));
        invitation.remove();
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run hooks/useInvitationOpening.test.tsx`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Create `lib/openings/loadPicture.ts`:

```ts
// Settles once the browser has the picture, or can't get it.
export function loadPicture(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('An opening picture did not load'));
        image.src = url;
    });
}
```

Create `lib/openings/registry.ts`:

```ts
import type { OpeningComponent } from '@/lib/openings/opening';
import type { OpeningId } from '@/lib/openings/openings';

// Each opening's code, loaded only for an event that has it.
export const OPENINGS: Record<OpeningId, () => Promise<OpeningComponent>> = {
    envelope: () => import('@/components/openings/EnvelopeOpening').then((module) => module.EnvelopeOpening),
};
```

Create `hooks/useReadyOpening.ts`:

```ts
'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import { loadPicture } from '@/lib/openings/loadPicture';
import { type OpeningComponent, WIDE_FROM } from '@/lib/openings/opening';
import { type OpeningLook, openingPictures } from '@/lib/openings/openingLook';
import type { OpeningId } from '@/lib/openings/openings';
import { OPENINGS } from '@/lib/openings/registry';

// An opening once its code and its pictures are here; null until then, or while none is asked for.
export function useReadyOpening(id: OpeningId | null, look: OpeningLook, onFail: () => void): OpeningComponent | null {
    const [ready, setReady] = useState<{ id: OpeningId; Component: OpeningComponent } | null>(null);
    const fail = useEffectEvent(onFail);

    useEffect(() => {
        if (!id) return;
        let left = false;
        const pictures = openingPictures(look, window.innerWidth >= WIDE_FROM);
        Promise.all([OPENINGS[id](), ...pictures.map(loadPicture)]).then(
            ([Component]) => {
                if (!left) setReady({ id, Component });
            },
            () => {
                if (!left) fail();
            },
        );
        return () => {
            left = true;
        };
    }, [id, look]);

    return ready?.id === id ? ready.Component : null;
}
```

Change `hooks/usePostModal.ts`:

```diff
--- a/hooks/usePostModal.ts
+++ b/hooks/usePostModal.ts
@@ -4,7 +4,7 @@ import { useSearchParams } from 'next/navigation';
 
 import { pushPageEntry } from '@/lib/overlayHistory';
 
-const POST_PARAM = 'post';
+export const POST_PARAM = 'post';
 // Older links can still carry these; closing the modal drops them too.
 const LEGACY_PARAMS = ['media', 'view'];
 
```

Create `hooks/useInvitationOpening.ts`:

```ts
'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { SECTION_PARAM } from '@/hooks/useFeedSectionJump';
import type { FeedTopView } from '@/hooks/useFeedTop';
import { useIsDemoRoute } from '@/hooks/useIsDemoRoute';
import { POST_PARAM } from '@/hooks/usePostModal';
import { useReadyOpening } from '@/hooks/useReadyOpening';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { OpeningComponent } from '@/lib/openings/opening';
import { type OpeningLook, openingLook } from '@/lib/openings/openingLook';
import { decideOpening, eventDayHasPassed } from '@/lib/openings/openingRules';
import { type OpeningId, openingOf } from '@/lib/openings/openings';
import { markOpeningSeen, openingSeen, serverOpeningSeen, subscribeOpeningSeen } from '@/lib/openings/seenStore';

// An opening that isn't ready by then is left out, so it never stands between a guest and the invitation.
export const OPENING_WAIT_MS = 2000;

export type ShownOpening = { id: OpeningId; Component: OpeningComponent; look: OpeningLook };

type InvitationOpeningInput = {
    event: Pick<EventDetailResponseDto, 'id' | 'createdAt' | 'schedule' | 'sessions'>;
    // What this device remembers it by: the event's real id, which the signed-out page has apart from its own.
    seenId?: string | null;
    top: Pick<FeedTopView, 'opening' | 'ctx' | 'backdrop' | 'pageBackground' | 'defaultLook'>;
    // The page shows the Invitation and nobody is editing it.
    invitation: boolean;
    isHost: boolean;
    // The viewer's role and the saved layout have loaded.
    settled: boolean;
};

// The opening of an invitation: whether it plays on this visit, and playing it again.
export function useInvitationOpening({ event, seenId, top, invitation, isHost, settled }: InvitationOpeningInput) {
    const id = seenId ?? event.id;
    const seen = useSyncExternalStore(subscribeOpeningSeen, () => openingSeen(id), serverOpeningSeen);
    // Read once: the page takes ?section= out of its address as soon as it opens.
    const params = useSearchParams();
    const [linked] = useState(() => params.has(SECTION_PARAM) || params.has(POST_PARAM));
    const isDemo = useIsDemoRoute();
    const opening = openingOf(top.opening, isDemo ? null : event.createdAt);

    const [run, setRun] = useState<'first' | 'again' | null>(null);
    const [leftOut, setLeftOut] = useState(false);
    const decision = decideOpening({
        opening,
        invitation,
        isHost,
        settled,
        seen,
        dayPassed: eventDayHasPassed(event),
        linked: linked || leftOut,
    });
    // Held from here on: the guest's tap marks it seen while it still plays.
    if (decision === 'play' && run === null) setRun('first');

    const { ctx, backdrop, pageBackground, defaultLook } = top;
    const look = useMemo(() => openingLook({ ctx, backdrop, pageBackground, defaultLook }), [ctx, backdrop, pageBackground, defaultLook]);
    const leaveOut = () => {
        setLeftOut(true);
        setRun(null);
    };
    const Component = useReadyOpening(run && opening, look, leaveOut);

    const loading = decision === 'wait' || (run !== null && Component === null);
    const onTooSlow = useEffectEvent(leaveOut);
    useEffect(() => {
        if (!loading) return;
        const timer = setTimeout(() => onTooSlow(), OPENING_WAIT_MS);
        return () => clearTimeout(timer);
    }, [loading]);

    // The invitation, which takes the focus at the end.
    const pageRef = useRef<HTMLDivElement>(null);
    const end = () => {
        setRun(null);
        requestAnimationFrame(() => pageRef.current?.focus({ preventScroll: true }));
    };
    const markSeen = () => markOpeningSeen(id);
    const playAgain = () => setRun('again');

    return {
        // The page keeps its loading state.
        waiting: decision === 'wait' || (run === 'first' && Component === null),
        // On its way or playing for the first time: the page's own first-visit things wait for it.
        arriving: decision === 'wait' || run === 'first',
        shown: run && opening && Component ? ({ id: opening, Component, look } satisfies ShownOpening) : null,
        // Null where the invitation has none.
        playAgain: invitation && opening ? playAgain : null,
        pageRef,
        markSeen,
        end,
    };
}

// Without the page's ref, which goes straight to its element.
export type InvitationOpeningState = Omit<ReturnType<typeof useInvitationOpening>, 'pageRef'>;
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run hooks/useInvitationOpening.test.tsx`
Expected: PASS, 14 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint hooks/useInvitationOpening.test.tsx lib/openings/loadPicture.ts lib/openings/registry.ts hooks/useReadyOpening.ts hooks/usePostModal.ts hooks/useInvitationOpening.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add hooks/useInvitationOpening.test.tsx lib/openings/loadPicture.ts lib/openings/registry.ts hooks/useReadyOpening.ts hooks/usePostModal.ts hooks/useInvitationOpening.ts
git commit -m "KAN-349: Decide whether an opening plays on this visit" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 9: The full-screen layer

The tap area, the hint, Skip, Escape, focus and reduced motion, the same for every opening. It jumps to the page's top without `scrollAppToTop`, which moves there slowly (`html` scrolls smoothly) and would show.

**Files:**
- Test: `lib/scrollContainer.test.ts`
- Test: `components/openings/OpeningOverlay.test.tsx`
- Modify: `lib/scrollContainer.ts`
- Create: `hooks/useOpeningOverlay.ts`
- Create: `components/openings/OpeningOverlay.tsx`
- Create: `components/openings/OpeningOverlay.stories.tsx`

- [ ] **Step 1: Write the failing tests**

Change `lib/scrollContainer.test.ts`:

```diff
--- a/lib/scrollContainer.test.ts
+++ b/lib/scrollContainer.test.ts
@@ -1,13 +1,26 @@
 // lib/scrollContainer.test.ts
 import { afterEach, describe, expect, it, vi } from 'vitest';
 
-import { scrollAppToTop } from '@/lib/scrollContainer';
+import { scrollAppTo, scrollAppToTop } from '@/lib/scrollContainer';
 
 afterEach(() => {
     document.body.innerHTML = '';
     vi.restoreAllMocks();
 });
 
+describe('scrollAppTo', () => {
+    it('jumps there, whichever of the two scrolls', () => {
+        const main = document.createElement('main');
+        document.body.append(main);
+        const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
+
+        scrollAppTo(320);
+
+        expect(main.scrollTop).toBe(320);
+        expect(scrollTo).toHaveBeenCalledWith({ top: 320, behavior: 'instant' });
+    });
+});
+
 describe('scrollAppToTop', () => {
     // The app shell scrolls its <main>, not the window, so both go back to the top.
     it('resets the main scroll area and the window', () => {
```

Create `components/openings/OpeningOverlay.test.tsx`:

```tsx
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EnvelopeOpening } from '@/components/openings/EnvelopeOpening';
import { OpeningOverlay } from '@/components/openings/OpeningOverlay';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import { stubAnimations } from '@/lib/openings/__fixtures__/animations';
import { openingLook } from '@/lib/openings/openingLook';

const motion = vi.hoisted(() => ({ reduced: false }));
vi.mock('framer-motion', () => ({ useReducedMotion: () => motion.reduced }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

const look = openingLook({
    ctx: buildRenderContext(
        { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] },
        SAMPLE_THEME,
        (id) => `/${id}.webp`,
    ),
    backdrop: null,
    pageBackground: null,
    defaultLook: null,
});
const WORDS = { title: 'Μαρία & Γιώργος', mark: { kind: 'initials', first: 'Μ', second: 'Γ' }, date: 'Κυριακή 29 Αυγούστου 2027' } as const;

function show() {
    const onSeen = vi.fn();
    const onEnd = vi.fn();
    render(
        <OpeningOverlay
            opening={{ id: 'envelope', Component: EnvelopeOpening, look }}
            words={WORDS}
            lang="el"
            fontFaces=""
            onSeen={onSeen}
            onEnd={onEnd}
        />,
    );
    return { onSeen, onEnd };
}

const tapArea = () => screen.getByRole('button', { name: 'open' });
const rootFade = (played: ReturnType<typeof stubAnimations>) => played.filter(({ frames }) => frames.length === 2 && frames[1].opacity === 0).at(-1)!;

afterEach(() => {
    cleanup();
    motion.reduced = false;
});

describe('OpeningOverlay', () => {
    it('waits for a tap, with its names, its hint and a way out', async () => {
        stubAnimations();
        const { onSeen, onEnd } = show();
        expect(screen.getByRole('dialog', { name: 'open' })).toBeTruthy();
        expect(screen.getByRole('img', { name: 'names.envelope' })).toBeTruthy();
        expect(screen.getByText('hint')).toBeTruthy();
        await waitFor(() => expect(document.activeElement).toBe(tapArea()));
        expect(onSeen).not.toHaveBeenCalled();
        expect(onEnd).not.toHaveBeenCalled();
    });

    it('opens on the tap and ends after its last move', async () => {
        const played = stubAnimations();
        const { onSeen, onEnd } = show();
        fireEvent.click(tapArea(), { detail: 1, clientX: 40, clientY: 60 });
        expect(onSeen).toHaveBeenCalledTimes(1);
        expect(played.length).toBeGreaterThan(5);
        expect(onEnd).not.toHaveBeenCalled();

        // A second tap changes nothing.
        const moves = played.length;
        fireEvent.click(tapArea(), { detail: 1 });
        expect(played.length).toBe(moves);

        await act(async () => played.at(-1)!.finish());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['Skip', () => fireEvent.click(screen.getByRole('button', { name: 'skip' }))],
        ['Escape', () => fireEvent.keyDown(tapArea(), { key: 'Escape' })],
    ])('leaves with a short fade on %s', async (_what, leave) => {
        const played = stubAnimations();
        const { onSeen, onEnd } = show();
        leave();
        expect(onSeen).toHaveBeenCalledTimes(1);
        expect(rootFade(played).options.duration).toBe(250);
        await act(async () => rootFade(played).finish());
        await waitFor(() => expect(onEnd).toHaveBeenCalledTimes(1));
    });

    it('only fades with reduced motion', async () => {
        motion.reduced = true;
        const played = stubAnimations();
        const { onSeen, onEnd } = show();
        fireEvent.click(tapArea());
        expect(onSeen).toHaveBeenCalledTimes(1);
        expect(played).toHaveLength(1);
        expect(played[0].options.duration).toBe(400);
        await act(async () => played[0].finish());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });

    it('goes straight to the invitation in a browser that cannot animate', () => {
        const { onEnd } = show();
        fireEvent.click(tapArea());
        expect(onEnd).toHaveBeenCalledTimes(1);
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/scrollContainer.test.ts components/openings/OpeningOverlay.test.tsx`
Expected: FAIL: `scrollAppTo` is not a function, and `OpeningOverlay` is not there yet.

- [ ] **Step 3: Write the code**

Change `lib/scrollContainer.ts`:

```diff
--- a/lib/scrollContainer.ts
+++ b/lib/scrollContainer.ts
@@ -7,6 +7,13 @@ export function closestScrollContainer(element: HTMLElement | null): HTMLElement
     return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
 }
 
+// Straight to a place in the app's scroll area and on the page itself (only one of them scrolls), with no movement.
+export function scrollAppTo(top: number): void {
+    const main = document.querySelector('main');
+    if (main) main.scrollTop = top;
+    window.scrollTo({ top, behavior: 'instant' });
+}
+
 // Back to the top of the app's scroll area (the app shell's <main>) and of the page itself.
 export function scrollAppToTop(): void {
     const main = document.querySelector('main');
```

Create `hooks/useOpeningOverlay.ts`:

```ts
'use client';

import { useReducedMotion } from 'framer-motion';
import { type MouseEvent, useCallback, useLayoutEffect, useRef, useState } from 'react';

import { useWindowSize } from '@/hooks/useWindowSize';
import type { OpeningTap, Size } from '@/lib/openings/opening';
import { fadeAway } from '@/lib/openings/timeline';
import { scrollAppTo } from '@/lib/scrollContainer';

const SKIP_MS = 250;
const REDUCED_MS = 400;

type OpeningOverlayInput = {
    // The guest opened or skipped it.
    onSeen: () => void;
    // It is over: the page takes it away.
    onEnd: () => void;
};

// The full-screen layer around an opening: a tap opens it, Skip and Escape leave it out, and it ends once.
export function useOpeningOverlay({ onSeen, onEnd }: OpeningOverlayInput) {
    const rootRef = useRef<HTMLDivElement>(null);
    const tapRef = useRef<HTMLButtonElement>(null);
    const screen = useWindowSize();
    const reduced = useReducedMotion();
    // Held from the tap on, so a phone's address bar coming or going doesn't redraw it while it moves.
    const [held, setHeld] = useState<{ size: Size; tap: OpeningTap } | null>(null);
    const [leaving, setLeaving] = useState(false);
    const over = useRef(false);

    // It opens onto the invitation's top, also after a reload further down.
    useLayoutEffect(() => scrollAppTo(0), []);

    const end = useCallback(() => {
        if (over.current) return;
        over.current = true;
        onEnd();
    }, [onEnd]);
    const leave = useCallback(
        (duration: number) => {
            setLeaving(true);
            fadeAway(rootRef.current, duration, end);
        },
        [end],
    );

    const open = useCallback(
        ({ detail, clientX, clientY }: MouseEvent) => {
            if (held || leaving) return;
            onSeen();
            if (reduced) {
                leave(REDUCED_MS);
                return;
            }
            // Enter and Space have no place on the screen: from the middle.
            setHeld({ size: screen, tap: detail > 0 ? { x: clientX, y: clientY } : { x: screen.width / 2, y: screen.height / 2 } });
        },
        [held, leave, leaving, onSeen, reduced, screen],
    );
    const skip = useCallback(() => {
        if (leaving) return;
        onSeen();
        leave(SKIP_MS);
    }, [leave, leaving, onSeen]);
    // Escape.
    const onOpenChange = useCallback((next: boolean) => !next && skip(), [skip]);

    return { rootRef, tapRef, size: held?.size ?? screen, tap: held?.tap ?? null, closed: !held && !leaving, open, skip, onOpenChange, end };
}
```

Create `components/openings/OpeningOverlay.tsx`:

```tsx
'use client';

import '@/components/openings/openings.css';

import { Dialog } from '@base-ui/react/dialog';
import { useTranslations } from 'next-intl';

import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';
import type { ShownOpening } from '@/hooks/useInvitationOpening';
import { useOpeningOverlay } from '@/hooks/useOpeningOverlay';
import type { OpeningWords } from '@/lib/openings/opening';
import { cn } from '@/lib/utils';

type OpeningOverlayProps = {
    opening: ShownOpening;
    words: OpeningWords;
    lang: string;
    // The theme's uploaded fonts (FeedTopView).
    fontFaces: string;
    onSeen: () => void;
    onEnd: () => void;
};

// An opening over the whole screen. A modal dialog, so the page behind it can't be reached or scrolled; it is portalled
// to the body because the page shell carries a transform.
export function OpeningOverlay({ opening, words, lang, fontFaces, onSeen, onEnd }: OpeningOverlayProps) {
    const t = useTranslations('InvitationOpening');
    const { id, Component, look } = opening;
    const { rootRef, tapRef, size, tap, closed, open, skip, onOpenChange, end } = useOpeningOverlay({ onSeen, onEnd });

    return (
        <Dialog.Root open onOpenChange={onOpenChange} disablePointerDismissal>
            <Dialog.Portal>
                <Dialog.Popup
                    ref={rootRef}
                    aria-label={t('open')}
                    initialFocus={tapRef}
                    finalFocus={false}
                    className={cn(
                        'opening-root fixed inset-0 z-70 touch-manipulation overflow-hidden outline-none select-none',
                        INVITATION_FONT_CLASSES,
                    )}
                >
                    {/* Uploaded fonts: built only from validated names and urls, so safe to inline */}
                    {fontFaces && <style>{fontFaces}</style>}

                    {/* The opening */}
                    <div role="img" aria-label={t(`names.${id}`)} lang={lang}>
                        <Component {...words} look={look} size={size} hint={t('hint')} tap={tap} onEnd={end} />
                    </div>

                    {/* Tap anywhere */}
                    <button
                        ref={tapRef}
                        type="button"
                        data-opening-tap=""
                        aria-label={t('open')}
                        onClick={open}
                        className="absolute inset-0 cursor-pointer outline-none focus-visible:outline-2 focus-visible:-outline-offset-6"
                        style={{ outlineColor: look.ink }}
                    />

                    {/* Skip */}
                    <button
                        type="button"
                        onClick={skip}
                        className={cn(
                            'absolute top-[calc(0.625rem+env(safe-area-inset-top))] right-2.5 min-h-11 rounded-full px-3.5 text-[15px] underline underline-offset-4 transition-opacity duration-200',
                            !closed && 'pointer-events-none opacity-0',
                        )}
                        style={{ background: `${look.paper}CC`, color: look.ink }}
                    >
                        {t('skip')}
                    </button>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
```

Create `components/openings/OpeningOverlay.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { EnvelopeOpening } from '@/components/openings/EnvelopeOpening';
import { OpeningOverlay } from '@/components/openings/OpeningOverlay';

const meta = {
    title: 'Feed/Openings/Overlay',
    component: OpeningOverlay,
    parameters: { layout: 'fullscreen' },
    args: {
        opening: { id: 'envelope', Component: EnvelopeOpening, look: PAINTED_LOOK },
        words: { title: 'Μαρία & Γιώργος', mark: { kind: 'initials', first: 'Μ', second: 'Γ' }, date: 'Κυριακή 29 Αυγούστου 2027' },
        lang: 'el',
        fontFaces: '',
        onSeen: fn(),
        onEnd: fn(),
    },
} satisfies Meta<typeof OpeningOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

// What a guest finds: the closed envelope, the hint and Skip.
export const Waiting: Story = {
    play: async () => {
        await waitForOpen('dialog');
    },
};

export const Skipped: Story = {
    tags: ['visual-skip'],
    play: async ({ args, globals }) => {
        await waitForOpen('dialog');
        await userEvent.click(screen.getByRole('button', { name: copyFor(globals).InvitationOpening.skip }));
        await expect(args.onSeen).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(args.onEnd).toHaveBeenCalledTimes(1));
    },
};
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/scrollContainer.test.ts components/openings/OpeningOverlay.test.tsx`
Expected: PASS, 9 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/scrollContainer.test.ts components/openings/OpeningOverlay.test.tsx lib/scrollContainer.ts hooks/useOpeningOverlay.ts components/openings/OpeningOverlay.tsx components/openings/OpeningOverlay.stories.tsx`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/scrollContainer.test.ts components/openings/OpeningOverlay.test.tsx lib/scrollContainer.ts hooks/useOpeningOverlay.ts components/openings/OpeningOverlay.tsx components/openings/OpeningOverlay.stories.tsx
git commit -m "KAN-349: The full-screen layer: tap, Skip and Escape" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 10: On both guest pages

The member feed and the signed-out one. Both keep their loading state until it is known whether the opening plays, and the tip, the install banner and the vendor prompt wait for it. The signed-out page remembers it by the event's real id, so joining doesn't show it again.

**Files:**
- Test: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx`
- Create: `components/openings/InvitationOpening.tsx`
- Create: `components/openings/OpeningAgainButton.tsx`
- Create: `components/openings/OpeningAgainButton.stories.tsx`
- Modify: `hooks/usePublicFeedView.ts`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`
- Modify: `components/publicFeed/PublicFeedContent.tsx`

- [ ] **Step 1: Write the failing tests**

Change `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx`:

```diff
--- a/app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx
+++ b/app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx
@@ -142,9 +142,9 @@ vi.mock('@/hooks/useVendors', async (importOriginal) => ({
 const fonts = vi.hoisted(() => ({ data: [] }));
 vi.mock('@/hooks/useAdminInvitationThemes', () => ({ useInvitationFonts: () => fonts }));
 vi.mock('@/components/feed/StoriesRow', () => ({ StoriesRow: () => null }));
-vi.mock('@/components/pwa/InstallAppBanner', () => ({ InstallAppBanner: () => null }));
+vi.mock('@/components/pwa/InstallAppBanner', () => ({ InstallAppBanner: () => <div data-testid="install-banner" /> }));
 vi.mock('@/components/story/StoryModal', () => ({ StoryModal: () => null }));
-vi.mock('@/components/vendors/VendorProfilePrompt', () => ({ VendorProfilePrompt: () => null }));
+vi.mock('@/components/vendors/VendorProfilePrompt', () => ({ VendorProfilePrompt: () => <div data-testid="vendor-prompt" /> }));
 vi.mock('@/components/feed/guestOffer/GuestOfferCard', () => ({ GuestOfferCard: () => null }));
 // The real viewer needs an IntersectionObserver, which jsdom doesn't have.
 vi.mock('@/components/feed/post/MediaViewer', () => ({ MediaViewer: () => <div data-testid="photo-viewer" /> }));
@@ -295,6 +295,43 @@ function openSettings(block: HTMLElement) {
     fireEvent.click(screen.getByRole('button', { name: 'sectionSettings.open' }));
 }
 
+// Its whole life is under test in useInvitationOpening and OpeningOverlay; here, what the page does around it.
+describe('FeedPageContent opening (KAN-349)', { timeout: 15_000 }, () => {
+    const withOpening = (opening: string): FeedLayoutDto => {
+        const base = defaultFeedLayout();
+        return { ...savedLayout(), document: { ...base, overrides: { opening } } };
+    };
+    const NEW_WEDDING = { flag: true, modules: SMD, layout: withOpening('envelope') };
+    const dialog = () => screen.findByRole('dialog', { name: 'open' }, { timeout: 10_000 });
+
+    it('shows a guest the opening over the invitation, and the button at its end', async () => {
+        renderFeed(null, NEW_WEDDING);
+        await dialog();
+        expect(screen.queryByTestId('install-banner')).toBeNull();
+        expect(screen.queryByTestId('vendor-prompt')).toBeNull();
+
+        // jsdom has no animations, so Skip ends it at once.
+        fireEvent.click(screen.getByRole('button', { name: 'skip' }));
+        await waitFor(() => expect(screen.queryByRole('dialog', { name: 'open' })).toBeNull());
+        expect(screen.getByTestId('install-banner')).toBeTruthy();
+        expect(screen.getByTestId('vendor-prompt')).toBeTruthy();
+        expect(follows(screen.getByRole('button', { name: 'again' }), screen.getByTestId('footer'))).toBe(true);
+    });
+
+    it('leaves a host alone until they ask for it', async () => {
+        renderFeed(null, { ...NEW_WEDDING, isHost: true });
+        expect(screen.queryByTestId('skeleton')).toBeNull();
+        fireEvent.click(screen.getByRole('button', { name: 'again' }));
+        await dialog();
+    });
+
+    it('has none, and no button, when the host wants none', () => {
+        renderFeed(null, { ...NEW_WEDDING, layout: withOpening('none') });
+        expect(screen.queryByTestId('skeleton')).toBeNull();
+        expect(screen.queryByRole('button', { name: 'again' })).toBeNull();
+    });
+});
+
 describe('FeedPageContent theme illustration', () => {
     it('passes the theme illustration to the banner', () => {
         renderFeed('https://media.example/dino.webp');
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx"`
Expected: FAIL, 2 tests: the page has no opening and no button to watch it again.

- [ ] **Step 3: Write the code**

Create `components/openings/InvitationOpening.tsx`:

```tsx
'use client';

import { useLocale } from 'next-intl';

import { OpeningOverlay } from '@/components/openings/OpeningOverlay';
import type { FeedTopView } from '@/hooks/useFeedTop';
import type { InvitationOpeningState } from '@/hooks/useInvitationOpening';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { openingWords } from '@/lib/openings/openingWords';

type InvitationOpeningProps = { opening: InvitationOpeningState; event: EventDetailResponseDto; view: FeedTopView };

// The invitation's opening while it plays, over the page (the member feed and the signed-out one).
export function InvitationOpening({ opening, event, view }: InvitationOpeningProps) {
    const locale = useLocale();
    if (!opening.shown) return null;

    return (
        <OpeningOverlay
            opening={opening.shown}
            words={openingWords(event, locale)}
            lang={view.lang}
            fontFaces={view.fontFaces}
            onSeen={opening.markSeen}
            onEnd={opening.end}
        />
    );
}
```

Create `components/openings/OpeningAgainButton.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';

// At the invitation's end: plays its opening again. Drawn straight on the page, as InvitationFooter.
export function OpeningAgainButton({ onPlay }: { onPlay: () => void }) {
    const t = useTranslations('InvitationOpening');

    return (
        <div className="on-page flex justify-center px-4 pt-6">
            <button type="button" onClick={onPlay} className="min-h-11 rounded-full border border-current px-4.5 text-sm text-ink">
                {t('again')}
            </button>
        </div>
    );
}
```

Create `components/openings/OpeningAgainButton.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { OpeningAgainButton } from '@/components/openings/OpeningAgainButton';

const meta = {
    title: 'Feed/Openings/Watch again',
    component: OpeningAgainButton,
    args: { onPlay: fn() },
} satisfies Meta<typeof OpeningAgainButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
```

Change `hooks/usePublicFeedView.ts`:

```diff
--- a/hooks/usePublicFeedView.ts
+++ b/hooks/usePublicFeedView.ts
@@ -65,5 +65,5 @@ export function usePublicFeedView({ token, feed, resolution, inviteToken }: Publ
     );
     const lockName = useCallback((type: SectionType) => (type === 'feedModule' ? '' : sectionName(type)), [sectionName]);
 
-    return { event, coverEvent, top, mode, rsvp, joinHref, moduleHref, locks, lockName };
+    return { event, realEventId: eventId, coverEvent, top, mode, rsvp, joinHref, moduleHref, locks, lockName };
 }
```

Change `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`:

```diff
--- a/app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx
+++ b/app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx
@@ -31,6 +31,8 @@ import { PublishQueueCards } from '@/components/feed/PublishQueueCards';
 import { FeedQuickActions } from '@/components/feed/quickActions/FeedQuickActions';
 import { LazyInvitationSetup } from '@/components/feed/setup/LazyInvitationSetup';
 import { StoriesRow } from '@/components/feed/StoriesRow';
+import { InvitationOpening } from '@/components/openings/InvitationOpening';
+import { OpeningAgainButton } from '@/components/openings/OpeningAgainButton';
 import { InstallAppBanner } from '@/components/pwa/InstallAppBanner';
 import { StoryModal } from '@/components/story/StoryModal';
 import { VendorProfilePrompt } from '@/components/vendors/VendorProfilePrompt';
@@ -52,6 +54,7 @@ import { useFeedTop } from '@/hooks/useFeedTop';
 import { useHideComposerFab } from '@/hooks/useHideComposerFab';
 import { useHideMobileTabBar } from '@/hooks/useHideMobileTabBar';
 import { useHideMobileTabBarOnScroll } from '@/hooks/useHideMobileTabBarOnScroll';
+import { useInvitationOpening } from '@/hooks/useInvitationOpening';
 import { useInvitationSetup } from '@/hooks/useInvitationSetup';
 import { usePendingFeedTheme } from '@/hooks/usePendingFeedTheme';
 import { useRsvpPromptVisible } from '@/hooks/useRsvpPromptVisible';
@@ -124,6 +127,8 @@ export function FeedPageContent() {
     const pageMode = editMode.editing ? 'invitation' : feedMode.pageMode;
     // The invitation has no header; its phone bar is the same bar as Social Feed's (KAN-344).
     const invitation = pageMode === 'invitation';
+    // The invitation arrives closed the first time a guest opens it (KAN-349).
+    const { pageRef, ...opening } = useInvitationOpening({ event, top, invitation: invitation && !editMode.editing, isHost, settled: editMode.settled });
     const wash = invitation && top.defaultLook ? defaultLookWash(top.defaultLook) : null;
     const coverEvent = useFeedPageTheme(event, top.pageBackground, top.backdrop, wash);
     // While the host edits, edit mode's own bar takes the bottom (FeedEditBar): no phone bar, no +, no Overview button.
@@ -172,7 +177,7 @@ export function FeedPageContent() {
     // KAN-344: the switch sits in the header on Social Feed and in the Invitation's top row; not while the host edits.
     const modeSwitch = feedMode.mode && !editMode.editing ? <FeedModeSwitch mode={feedMode.mode} onSelect={feedMode.select} /> : null;
     // The first time this browser shows the switch, a tip lights it up and says what it does.
-    const switchTip = useFeedModeSwitchTip(modeSwitch !== null && !setup.open);
+    const switchTip = useFeedModeSwitchTip(modeSwitch !== null && !setup.open && !opening.arriving);
     // The Edit pencil: desktop only, in the Invitation's top row (phones have it in the bar).
     const invitationPencil = editMode.canEdit && !editMode.editing ? <FeedEditPencil ref={editPencil} onClick={startEditing} /> : null;
     // A host's invitation with nothing on it yet asks them to press Edit.
@@ -258,12 +263,19 @@ export function FeedPageContent() {
         setStoryId(null);
     }
 
-    // The mode lives on this device: until it's known the page keeps its loading state, so it never flashes the wrong mode.
-    if (pageMode === null) return <FeedPageSkeleton header={feedMode.expected === 'invitation' ? 'hidden' : 'shown'} />;
+    // The mode lives on this device, and so does whether its opening was seen: until they're known the page keeps its
+    // loading state, so it never flashes the wrong mode, or the invitation before its opening.
+    if (pageMode === null || opening.waiting) return <FeedPageSkeleton header={feedMode.expected === 'invitation' ? 'hidden' : 'shown'} />;
 
     return (
-        // Desktop keeps no room for a phone bar, so the page makes it for the editing bar.
-        <div className={cn(feedColumnClass(invitation && isReadyInvitation(event)), editMode.editing && 'md:pb-20')}>
+        // Desktop keeps no room for a phone bar, so the page makes it for the editing bar. It takes the focus after an opening.
+        <div
+            ref={pageRef}
+            tabIndex={-1}
+            className={cn('outline-none', feedColumnClass(invitation && isReadyInvitation(event)), editMode.editing && 'md:pb-20')}
+        >
+            {/* Opening */}
+            <InvitationOpening opening={opening} event={event} view={top} />
             {/* Header: the invitation has a top row instead */}
             {!invitation && <Header modeSwitch={modeSwitch} />}
             {/* Invitation top row */}
@@ -275,7 +287,7 @@ export function FeedPageContent() {
                 <PendingThemeNotice onPick={editMode.canEdit ? pickTheme : undefined} onDismiss={dismissThemeNotice} />
             )}
             {/* Install */}
-            <InstallAppBanner />
+            {!opening.arriving && <InstallAppBanner />}
             {/* Invitation blocks, stories and RSVP */}
             {editMode.editing ? (
                 <LazyFeedEditTop
@@ -357,6 +369,9 @@ export function FeedPageContent() {
                 </section>
             )}
 
+            {/* Watch the opening again */}
+            {opening.playAgain && <OpeningAgainButton onPlay={opening.playAgain} />}
+
             {/* Footer */}
             {invitation && <InvitationFooter />}
 
@@ -384,7 +399,7 @@ export function FeedPageContent() {
             {isHost && !setup.open && <PartnerBrandingPromptModal eventId={eventId} prompt={event.partnerBrandingPrompt} />}
 
             {/* Vendor profile prompt */}
-            {!isHost && <VendorProfilePrompt eventId={eventId} />}
+            {!isHost && !opening.arriving && <VendorProfilePrompt eventId={eventId} />}
         </div>
     );
 }
```

Change `components/publicFeed/PublicFeedContent.tsx`:

```diff
--- a/components/publicFeed/PublicFeedContent.tsx
+++ b/components/publicFeed/PublicFeedContent.tsx
@@ -3,9 +3,13 @@
 import { useTranslations } from 'next-intl';
 
 import { EventInfoSection } from '@/components/feed/EventInfoSection';
+import { FeedPageSkeleton } from '@/components/feed/FeedPageSkeleton';
 import { FeedTop } from '@/components/feed/layout/FeedTop';
 import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
+import { InvitationOpening } from '@/components/openings/InvitationOpening';
+import { OpeningAgainButton } from '@/components/openings/OpeningAgainButton';
 import { PublicFeedRsvpBlock } from '@/components/publicFeed/PublicFeedRsvpBlock';
+import { useInvitationOpening } from '@/hooks/useInvitationOpening';
 import { usePublicFeedParts } from '@/hooks/usePublicFeedParts';
 import type { usePublicFeedView } from '@/hooks/usePublicFeedView';
 import { feedColumnClass } from '@/lib/feedColumn';
@@ -18,11 +22,22 @@ type PublicFeedContentProps = { view: ReturnType<typeof usePublicFeedView> };
 // RSVP without an account, and one lock at the end for the photos and posts.
 export function PublicFeedContent({ view }: PublicFeedContentProps) {
     const t = useTranslations('FeedLayout.locked');
-    const { event, top, mode, rsvp, joinHref } = view;
+    const { event, realEventId, top, mode, rsvp, joinHref } = view;
     const { cover, moduleBlock, locked } = usePublicFeedParts(view);
+    // The same opening members get, remembered by the event's real id: joining afterwards doesn't show it again (KAN-349).
+    const { pageRef, ...opening } = useInvitationOpening({ event, seenId: realEventId, top, invitation: mode === 'invitation', isHost: false, settled: true });
+
+    if (opening.waiting) return <FeedPageSkeleton header="hidden" />;
 
     return (
-        <div className={cn(feedColumnClass(mode === 'invitation' && isReadyInvitation(event)), 'pb-10')}>
+        <div
+            ref={pageRef}
+            tabIndex={-1}
+            className={cn('outline-none', feedColumnClass(mode === 'invitation' && isReadyInvitation(event)), 'pb-10')}
+        >
+            {/* Opening */}
+            <InvitationOpening opening={opening} event={event} view={top} />
+
             {/* Invitation */}
             <FeedTop
                 view={top}
@@ -36,6 +51,9 @@ export function PublicFeedContent({ view }: PublicFeedContentProps) {
                 locked={locked}
             />
 
+            {/* Watch the opening again */}
+            {opening.playAgain && <OpeningAgainButton onPlay={opening.playAgain} />}
+
             {/* Photos and posts, behind joining */}
             <MembersOnlyLock title={t('feed')} joinHref={joinHref} />
         </div>
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx"`
Expected: PASS, 74 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx" components/openings/InvitationOpening.tsx components/openings/OpeningAgainButton.tsx components/openings/OpeningAgainButton.stories.tsx hooks/usePublicFeedView.ts "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx" components/publicFeed/PublicFeedContent.tsx`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.test.tsx" components/openings/InvitationOpening.tsx components/openings/OpeningAgainButton.tsx components/openings/OpeningAgainButton.stories.tsx hooks/usePublicFeedView.ts "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx" components/publicFeed/PublicFeedContent.tsx
git commit -m "KAN-349: Openings on the feed, signed in and signed out" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 11: Check it and open the PR

- [ ] **Step 1: Run every check**

These don't depend on each other: run the first three at the same time, then the build alone, because it needs the memory.

```bash
npx tsc --noEmit
npx eslint .
npx vitest run
NODE_OPTIONS=--max-old-space-size=9000 npx next build --webpack
```

Expected: no errors, all tests pass, the build finishes. If a dev server ran, `git checkout -- AGENTS.md`.

- [ ] **Step 2: See it on a real page**

Follow the `checking-signed-in-ui-locally` skill. On an event with the invitation, created after `OPENING_SINCE`, at 375 and 1280 px:

| Check | Expected |
|---|---|
| Guest opens the invitation for the first time | Loading state, then the closed envelope. No flash of the invitation. |
| Tap | About 3 s, ends on the invitation with no blank moment |
| Reload | No envelope |
| Skip, Escape | The invitation, and it stays away after a reload |
| "Ξανά το άνοιγμα" at the end | Plays again |
| The same event signed out (`/q/{token}/feed`), then join | Not shown twice |
| A host | Never by itself, only with the button |
| A `?post=` link | Straight to the post |
| An invitation with a cover photo | Look closely at the last fade, where the photo appears |

- [ ] **Step 3: Ask the owner, then push and open the PR into `staging`**

```bash
git push -u origin HEAD
gh pr create --base staging --title "KAN-349: Openings: the envelope, for guests" --body-file - <<'EOF'
Guests see a closed envelope the first time they open an invitation, and a tap opens it onto the invitation. Hosts never see it by themselves; everyone can watch it again from a button at the end.

Events created from `OPENING_SINCE` get it. Older events don't until their host picks one (next PRs of the epic). Released together with those.

Needs the backend field, already on staging. Spec: docs/superpowers/specs/2026-12-25-invitation-openings-design.md

Checked: tsc, eslint, vitest, build, and the table in Task 11 of the plan at 375 and 1280 px. SEO: no new route, no metadata changed.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
```

- [ ] **Step 4: Wait for the owner on the visual check**

New stories always make `visual-regression` red. Send the owner the report link. Never tick the box. Then follow the `landing-a-pr-on-staging` skill.

## KAN-350: doors, bow and glass

### Task 12: Branch

KAN-349 must be merged into `staging` first.

- [ ] **Step 1: Start a branch from the latest staging, in the same worktree**

```bash
cd /c/Users/User/WebstormProjects/storywall/.claude/worktrees/invitation-openings
git fetch origin
git status --short
git switch -c claude/kan-350-openings origin/staging
node .claude/skills/starting-work-in-a-worktree/scripts/setup-worktree.mjs
```

Expected: `git status` prints nothing, and the script finds the branch up to date and `node_modules` in place.

### Task 13: Colours for text on the page and on glass

The bow's title stands straight on the page's background, and the glass's initials stand over a page of any colour. Both need their own readable ink.

**Files:**
- Test: `lib/openings/openingLook.test.ts`
- Modify: `lib/openings/openingLook.ts`

- [ ] **Step 1: Write the failing tests**

Change `lib/openings/openingLook.test.ts`:

```diff
--- a/lib/openings/openingLook.test.ts
+++ b/lib/openings/openingLook.test.ts
@@ -7,6 +7,7 @@ import { buildRenderContext, type MediaResolver } from '@/lib/invitation/render'
 import { SAMPLE_THEME } from '@/lib/invitation/samples';
 import type { ThemeDesign } from '@/lib/invitation/theme';
 import { liningOf, openingLook, type OpeningLookSource, openingPictures, pageStyle, topStyle } from '@/lib/openings/openingLook';
+import { contrastOn } from '@/lib/pageTone';
 
 const slot = (name: string) => ({ mode: 'cover' as const, mobile: { mediaId: `${name}-m` }, desktop: { mediaId: `${name}-d` }, stableRepeat: false });
 const media: MediaResolver = (id) => `/${id}.webp`;
@@ -41,8 +42,21 @@ describe('openingLook', () => {
         { primary: '#f09d9d', secondary: '#ffffff', text: '#db667e' },
         { primary: '#fff', secondary: '#ffffff', text: '#ffffff' },
     ])('writes on the paper in a colour that reads: $text on $primary', (colors) => {
-        const { ink, paper } = look({ colors });
+        const { ink, paper, glassInk } = look({ colors });
         expect(contrastRatio(ink, paper)).toBeGreaterThanOrEqual(4.5);
+        // Frosted glass over a black page.
+        expect(contrastRatio(glassInk, '#8C8C8C')).toBeGreaterThanOrEqual(3);
+    });
+
+    it("writes on the page's own background in a colour that reads", () => {
+        const dark = { mean: 0.12, dark: 0.11, light: 0.15 };
+        const { pageInk } = look({ colors: WEDDING }, { backdrop: { ...backdrop(false)!, pictureTone: dark } });
+        expect(contrastOn(dark, pageInk)).toBeGreaterThanOrEqual(4.5);
+        expect(contrastRatio(look({ colors: WEDDING }, { pageBackground: '#112233' }).pageInk, '#112233')).toBeGreaterThanOrEqual(4.5);
+        // Nothing to go by, or already readable: the ink of the paper.
+        const { ink } = look({ colors: WEDDING });
+        expect(look({ colors: WEDDING }, { backdrop: backdrop(false) }).pageInk).toBe(ink);
+        expect(look({ colors: WEDDING }).pageInk).toBe(ink);
     });
 
     it('draws on the page the invitation has', () => {
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/openings/openingLook.test.ts`
Expected: FAIL, 11 tests: `pageInk` and `glassInk` are undefined.

- [ ] **Step 3: Write the code**

Change `lib/openings/openingLook.ts`:

```diff
--- a/lib/openings/openingLook.ts
+++ b/lib/openings/openingLook.ts
@@ -3,8 +3,10 @@ import type { CSSProperties } from 'react';
 import type { FeedTopView } from '@/hooks/useFeedTop';
 import { contrastRatio, MIN_INK_CONTRAST, mixColors } from '@/lib/contrast';
 import { defaultLookWash } from '@/lib/defaultLook';
+import { feedBackdropSurface } from '@/lib/feedPageBackdrop';
 import { colorInputValue } from '@/lib/invitation/colorInput';
 import { cssUrl } from '@/lib/invitation/render';
+import { readableShade } from '@/lib/pageTone';
 
 export type OpeningPicture = { mobile: string; desktop: string };
 
@@ -20,6 +22,10 @@ export type OpeningLook = {
     dark: string;
     // Text on the paper.
     ink: string;
+    // The title straight on the page's background.
+    pageInk: string;
+    // The initials on the frosted glass, over a page of any colour.
+    glassInk: string;
     seal: string;
     titleFont: string;
     bodyFont: string;
@@ -30,22 +36,35 @@ export type OpeningLook = {
 };
 
 const INK_END = '#1C1408';
+// Enough for big letters (WCAG).
+const MIN_BIG_CONTRAST = 3;
+// How white the frosted glass is where the initials stand (.opening-frost), over the darkest page there can be.
+const DARKEST_GLASS = mixColors('#000000', '#FFFFFF', 0.55);
 
-function readableInk(paper: string, text: string): string {
+function readableInk(paper: string, text: string, contrast: number): string {
     for (let amount = 0.22; amount < 1; amount += 0.06) {
         const ink = mixColors(text, INK_END, amount);
-        if (contrastRatio(ink, paper) >= MIN_INK_CONTRAST) return ink;
+        if (contrastRatio(ink, paper) >= contrast) return ink;
     }
     return INK_END;
 }
 
 export type OpeningLookSource = Pick<FeedTopView, 'ctx' | 'backdrop' | 'pageBackground' | 'defaultLook'>;
 
-export function openingLook({ ctx, backdrop, pageBackground, defaultLook }: OpeningLookSource): OpeningLook {
+// What the page looks like behind text; null for a theme's picture nobody has measured.
+function pageSurface({ backdrop, pageBackground, defaultLook }: OpeningLookSource) {
+    if (pageBackground) return pageBackground;
+    return backdrop ? feedBackdropSurface(backdrop) : (defaultLook?.tint ?? '#FFFFFF');
+}
+
+export function openingLook(source: OpeningLookSource): OpeningLook {
+    const { ctx, backdrop, pageBackground, defaultLook } = source;
     const { colors, backgrounds } = ctx.theme;
     const line = colorInputValue(colors.primary, '#b89c75');
     const text = colorInputValue(colors.text, '#3d3428');
     const paper = mixColors('#FFFFFF', line, 0.27);
+    const ink = readableInk(paper, text, MIN_INK_CONTRAST);
+    const surface = pageSurface(source);
     const { mobile, desktop } = backgrounds.top;
     const topMobile = mobile && ctx.media(mobile.mediaId);
     const topDesktop = desktop && ctx.media(desktop.mediaId);
@@ -57,7 +76,9 @@ export function openingLook({ ctx, backdrop, pageBackground, defaultLook }: Open
         side: mixColors(paper, line, 0.16),
         low: mixColors(paper, '#FFFFFF', 0.28),
         dark: mixColors(line, '#2A2015', 0.35),
-        ink: readableInk(paper, text),
+        ink,
+        pageInk: surface ? readableShade(surface, ink) : ink,
+        glassInk: readableInk(DARKEST_GLASS, text, MIN_BIG_CONTRAST),
         seal: mixColors(colorInputValue(colors.buttonBg, line), '#5A1F10', 0.14),
         titleFont: ctx.titleFont,
         bodyFont: ctx.bodyFont,
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/openings/openingLook.test.ts`
Expected: PASS, 15 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/openings/openingLook.test.ts lib/openings/openingLook.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/openings/openingLook.test.ts lib/openings/openingLook.ts
git commit -m "KAN-350: Readable text on the page and on frosted glass" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 14: How they move

The glass clears through a hole cut in its frosted layer. The hole is a polygon with the same number of points at every size, so every browser can move it. Nothing may fade the whole layer: a fade on a parent switches the blur off.

**Files:**
- Test: `lib/openings/otherOpenings.test.ts`
- Create: `lib/openings/doors.ts`
- Create: `lib/openings/bow.ts`
- Create: `lib/openings/glass.ts`

- [ ] **Step 1: Write the failing tests**

Create `lib/openings/otherOpenings.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { bowLayout, bowTimeline } from '@/lib/openings/bow';
import { doorsLayout, doorsTimeline, panelPath } from '@/lib/openings/doors';
import { glassLayout, glassTimeline, glassWithHole } from '@/lib/openings/glass';
import type { Timeline } from '@/lib/openings/timeline';

const SCREENS = [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
    { width: 1440, height: 900 },
];
const lastMove = ({ moves }: Timeline) => Math.max(...moves.map(({ delay, duration }) => delay + duration));
const TAP = { x: 100, y: 200 };

describe('every other opening', () => {
    it.each<[string, Timeline, number]>([
        ['doors', doorsTimeline(), 2200],
        ['bow', bowTimeline(), 2600],
        ['glass', glassTimeline(glassLayout(SCREENS[0]), TAP), 2000],
    ])('%s ends once everything has moved, in the time it was given', (_name, timeline, most) => {
        const end = timeline.fade.delay + timeline.fade.duration;
        expect(timeline.fade.delay).toBeGreaterThanOrEqual(lastMove(timeline));
        expect(end).toBeLessThanOrEqual(most);
    });
});

describe('doorsLayout', () => {
    it.each(SCREENS)('keeps the panels inside their doors, clear of the seal, on $width x $height', (screen) => {
        const { panels, half, seal } = doorsLayout(screen);
        for (const [door, list] of [
            [0, panels.left],
            [half, panels.right],
        ] as const) {
            for (const { x, y, width, height } of list) {
                expect(x).toBeGreaterThan(door);
                expect(x + width).toBeLessThan(door + half);
                expect(height).toBeGreaterThan(20);
                expect(y).toBeGreaterThan(0);
                expect(y + height).toBeLessThan(screen.height);
            }
            expect(list[0].y + list[0].height).toBeLessThan(screen.height / 2 - seal / 2);
            expect(list[1].y).toBeGreaterThan(screen.height / 2 + seal / 2);
        }
    });

    it('draws square and arched panels', () => {
        const panel = { x: 10, y: 20, width: 100, height: 200 };
        expect(panelPath({ ...panel, arched: false }, 0)).toBe('M10 220V20H110V220Z');
        expect(panelPath({ ...panel, arched: true }, 0)).toBe('M10 220V51Q10 20 60 20Q110 20 110 51V220Z');
    });
});

describe('bowLayout', () => {
    it.each(SCREENS)('keeps the bow on the screen on $width x $height', (screen) => {
        const { ribbon, bow, hint, title } = bowLayout(screen);
        expect(bow).toBeLessThanOrEqual(screen.width);
        expect(ribbon.top + bow / 2).toBeLessThan(screen.height);
        expect(title.top + title.height / 2).toBeLessThan(hint);
    });
});

describe('glassWithHole', () => {
    const screen = { width: 390, height: 844 };
    const points = (path: string) => path.split(',').length;

    it('has the same number of points at every size, so it can grow', () => {
        expect(points(glassWithHole(screen, TAP, 0))).toBe(points(glassWithHole(screen, TAP, 900)));
    });

    it('starts at the tap and ends past the farthest corner', () => {
        const { moves } = glassTimeline(glassLayout(screen), TAP);
        const [start, end] = moves.find(({ part }) => part === 'glass')!.frames;
        expect(start.clipPath).toBe(glassWithHole(screen, TAP, 0));
        const right = Number(/, 0px 0px, ([\d.]+)px 200\.0px/.exec(String(end.clipPath))?.[1]);
        expect(right - TAP.x).toBeGreaterThan(Math.hypot(290, 644));
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/openings/otherOpenings.test.ts`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Create `lib/openings/doors.ts`:

```ts
import { isWide, type Size } from '@/lib/openings/opening';
import { START_MOVES, type Timeline } from '@/lib/openings/timeline';

type Panel = { x: number; y: number; width: number; height: number; arched: boolean };

// Where the two doors' panels, the seal and the hint are, in pixels of the screen.
export type DoorsLayout = { wide: boolean; screen: Size; half: number; seal: number; panels: { left: Panel[]; right: Panel[] }; hint: number };

export function doorsLayout(screen: Size): DoorsLayout {
    const { width: W, height: H } = screen;
    const wide = isWide(screen);
    const half = W / 2;
    const unit = wide ? 1 : Math.min(1.5, Math.max(0.8, W / 390));
    const margin = (wide ? 34 : 20) * unit;
    // On a phone held sideways the seal makes room for the panels.
    const seal = Math.min((wide ? 120 : 112) * unit, H * 0.24);
    const width = half - margin * 1.7;
    const top = margin * 1.3;
    const gap = seal * 0.62;
    const tall = H / 2 - gap - top;
    const panels = (door: number): Panel[] => [
        { x: door + margin * 0.85, y: top, width, height: tall, arched: true },
        { x: door + margin * 0.85, y: H / 2 + gap, width, height: tall, arched: false },
    ];
    return { wide, screen, half, seal, panels: { left: panels(0), right: panels(half) }, hint: H - 54 - margin * 0.6 };
}

// The outline of a panel, this far in from its edge.
export function panelPath({ x, y, width, height, arched }: Panel, inset: number): string {
    const left = x + inset;
    const right = x + width - inset;
    const top = y + inset;
    const bottom = y + height - inset;
    if (!arched) return `M${left} ${bottom}V${top}H${right}V${bottom}Z`;
    const middle = x + width / 2;
    const shoulder = top + Math.min(width * 0.31, height * 0.4);
    return `M${left} ${bottom}V${shoulder}Q${left} ${top} ${middle} ${top}Q${right} ${top} ${right} ${shoulder}V${bottom}Z`;
}

const SWING = { duration: 1700, delay: 260, easing: 'cubic-bezier(.5,0,.15,1)' };

// The doors swing open, the light behind them fades into the invitation.
export function doorsTimeline(): Timeline {
    return {
        moves: [
            ...START_MOVES,
            { part: 'light', frames: [{ opacity: 1 }, { opacity: 0 }], duration: 1100, delay: 760, easing: 'ease-out' },
            { part: 'doorLeft', frames: [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(104deg)' }], ...SWING },
            { part: 'doorRight', frames: [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-104deg)' }], ...SWING },
        ],
        fade: { delay: 1960, duration: 160 },
    };
}
```

Create `lib/openings/bow.ts`:

```ts
import { isWide, type Size } from '@/lib/openings/opening';
import { EASE_MOVE, START_MOVES, type Timeline } from '@/lib/openings/timeline';

// Where the ribbon, its bow and the title are, in pixels of the screen.
export type BowLayout = {
    wide: boolean;
    screen: Size;
    // The ribbon's middle down the screen, and how wide it is.
    ribbon: { top: number; width: number };
    bow: number;
    title: Size & { size: number; top: number };
    hint: number;
};

export function bowLayout(screen: Size): BowLayout {
    const { width: W, height: H } = screen;
    const wide = isWide(screen);
    const unit = wide ? 1 : Math.min(1.5, Math.max(0.8, W / 390));
    return {
        wide,
        screen,
        ribbon: { top: H * 0.4, width: (wide ? 34 : 28) * unit },
        // Never taller than the space above the title.
        bow: Math.min((wide ? 330 : 270) * unit, H * 0.6),
        title: { size: 42 * unit, top: H * (wide ? 0.67 : 0.66), width: W * 0.88, height: H * 0.24 },
        hint: H - 60,
    };
}

const STILL = { transform: 'none', opacity: 1 };

// One loop pulled through the knot, and one tail falling. `side` is -1 on the left and 1 on the right.
const loop = (side: number): Keyframe[] => [
    STILL,
    { transform: `rotate(${14 * side}deg) scale(.86,.7)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${14 * side}px,34px) rotate(${48 * side}deg) scale(.3,.25)`, opacity: 0 },
];
const tail = (side: number): Keyframe[] => [STILL, { transform: `translate(${34 * side}px,46px) rotate(${-16 * side}deg)`, opacity: 0 }];

// The bow unties, the ribbon slides off both sides and the cover lifts away.
export function bowTimeline(): Timeline {
    const unties = { duration: 820, delay: 120, easing: EASE_MOVE };
    const falls = { duration: 760, delay: 260, easing: EASE_MOVE };
    const slides = { duration: 820, delay: 760, easing: EASE_MOVE };
    return {
        moves: [
            ...START_MOVES,
            // What hides the page while the cover arrives; from here on the cover does.
            { part: 'base', frames: [{ opacity: 0 }, { opacity: 0 }], duration: 1, delay: 0, easing: 'linear' },
            { part: 'loopLeft', frames: loop(-1), ...unties },
            { part: 'loopRight', frames: loop(1), ...unties },
            { part: 'tailLeft', frames: tail(-1), ...falls },
            { part: 'tailRight', frames: tail(1), ...falls },
            { part: 'knot', frames: [STILL, { transform: 'scale(.7)', opacity: 0 }], duration: 320, delay: 560, easing: 'ease-out' },
            { part: 'ribbonLeft', frames: [{ transform: 'translateX(0)' }, { transform: 'translateX(-102%)' }], ...slides },
            { part: 'ribbonRight', frames: [{ transform: 'translateX(0)' }, { transform: 'translateX(102%)' }], ...slides },
            {
                part: 'cover',
                frames: [{ transform: 'translateY(0)' }, { transform: 'translateY(-106%)' }],
                duration: 1150,
                delay: 1330,
                easing: 'cubic-bezier(.7,0,.15,1)',
            },
        ],
        fade: { delay: 2480, duration: 0 },
    };
}
```

Create `lib/openings/glass.ts`:

```ts
import { isWide, type OpeningTap, type Size } from '@/lib/openings/opening';
import { START_MOVES, type Timeline } from '@/lib/openings/timeline';

// The initials' drawing (100 by 100, see Mark) and the hint's top, in pixels of the screen.
export type GlassLayout = { screen: Size; mark: number; hint: number };

export function glassLayout(screen: Size): GlassLayout {
    const { width: W, height: H } = screen;
    const unit = isWide(screen) ? 1 : Math.min(1.5, Math.max(0.8, W / 390));
    return { screen, mark: 292 * unit, hint: H / 2 + 74 * unit };
}

const CORNERS = 96;

// Everything but a circle: the frosted layer, with the hole the guest looks through. A polygon of the same number of
// points at every size, which every browser can move smoothly.
export function glassWithHole({ width, height }: Size, { x, y }: OpeningTap, radius: number): string {
    const circle = Array.from({ length: CORNERS + 1 }, (_, index) => {
        const angle = (index / CORNERS) * Math.PI * 2;
        return `${(x + radius * Math.cos(angle)).toFixed(1)}px ${(y + radius * Math.sin(angle)).toFixed(1)}px`;
    });
    return `polygon(evenodd, 0px 0px, ${width}px 0px, ${width}px ${height}px, 0px ${height}px, 0px 0px, ${circle.join(', ')}, 0px 0px)`;
}

// The glass clears from the spot the guest tapped to the farthest corner. Nothing fades the whole of it: the blur would
// go with the first frame.
export function glassTimeline({ screen }: GlassLayout, tap: OpeningTap): Timeline {
    const farthest = Math.hypot(Math.max(tap.x, screen.width - tap.x), Math.max(tap.y, screen.height - tap.y));
    return {
        moves: [
            ...START_MOVES,
            { part: 'mark', frames: [{ opacity: 1 }, { opacity: 0 }], duration: 420, delay: 0, easing: 'ease-out' },
            {
                part: 'glass',
                // A little further than the corner, for the polygon's flat sides.
                frames: [{ clipPath: glassWithHole(screen, tap, 0) }, { clipPath: glassWithHole(screen, tap, farthest * 1.01) }],
                duration: 1500,
                delay: 120,
                easing: 'cubic-bezier(.5,0,.2,1)',
            },
        ],
        fade: { delay: 1620, duration: 0 },
    };
}
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/openings/otherOpenings.test.ts`
Expected: PASS, 14 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/openings/otherOpenings.test.ts lib/openings/doors.ts lib/openings/bow.ts lib/openings/glass.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/openings/otherOpenings.test.ts lib/openings/doors.ts lib/openings/bow.ts lib/openings/glass.ts
git commit -m "KAN-350: The movement of the doors, the bow and the glass" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 15: The three, drawn

Adding an opening is always these steps: its id, its name in both languages, its component in the registry, and its stories.

**Files:**
- Modify: `lib/openings/openings.ts`
- Modify: `messages/en.json`
- Modify: `messages/el.json`
- Modify: `components/openings/openings.css`
- Create: `components/openings/parts/Bow.tsx`
- Create: `components/openings/DoorsOpening.tsx`
- Create: `components/openings/BowOpening.tsx`
- Create: `components/openings/GlassOpening.tsx`
- Modify: `lib/openings/registry.ts`
- Create: `components/openings/DoorsOpening.stories.tsx`
- Create: `components/openings/BowOpening.stories.tsx`
- Create: `components/openings/GlassOpening.stories.tsx`

- [ ] **Step 1: Write the code**

Change `lib/openings/openings.ts`:

```diff
--- a/lib/openings/openings.ts
+++ b/lib/openings/openings.ts
@@ -1,6 +1,6 @@
 // The openings an invitation can arrive in (docs/superpowers/specs/2026-12-25-invitation-openings-design.md). Adding one:
 // its id here, its name under InvitationOpening.names, and its component in lib/openings/registry.ts.
-export const OPENING_IDS = ['envelope'] as const;
+export const OPENING_IDS = ['envelope', 'doors', 'bow', 'glass'] as const;
 export type OpeningId = (typeof OPENING_IDS)[number];
 
 // What a layout saves when its host wants none.
```

Change `messages/en.json`:

```diff
--- a/messages/en.json
+++ b/messages/en.json
@@ -6916,7 +6916,10 @@
         "skip": "Skip",
         "again": "Watch the opening again",
         "names": {
-            "envelope": "Envelope"
+            "envelope": "Envelope",
+            "doors": "Doors",
+            "bow": "Bow",
+            "glass": "Glass"
         }
     },
     "FeedModuleBlocks": {
```

Change `messages/el.json`:

```diff
--- a/messages/el.json
+++ b/messages/el.json
@@ -7045,7 +7045,10 @@
         "skip": "Παράλειψη",
         "again": "Ξανά το άνοιγμα",
         "names": {
-            "envelope": "Φάκελος"
+            "envelope": "Φάκελος",
+            "doors": "Πόρτες",
+            "bow": "Φιόγκος",
+            "glass": "Τζάμι"
         }
     },
     "FeedModuleBlocks": {
```

Change `components/openings/openings.css`:

```diff
--- a/components/openings/openings.css
+++ b/components/openings/openings.css
@@ -16,7 +16,24 @@
     transform: scale(0.985);
 }
 
+/* The page itself, blurred: nothing around it may carry an opacity or a filter, or it would have nothing to blur. */
+.opening-frost {
+    -webkit-backdrop-filter: blur(16px);
+    backdrop-filter: blur(16px);
+    background: linear-gradient(150deg, rgb(255 255 255 / 0.66), rgb(255 255 255 / 0.55) 45%, rgb(255 255 255 / 0.61));
+}
+
+@supports not ((backdrop-filter: blur(16px)) or (-webkit-backdrop-filter: blur(16px))) {
+    .opening-frost {
+        background: rgb(255 255 255 / 0.92);
+    }
+}
+
 @media (prefers-reduced-motion: no-preference) {
+    .opening-uncovers {
+        animation: opening-uncovers 800ms ease-out both;
+    }
+
     .opening-arrives {
         animation: opening-arrives 800ms cubic-bezier(0.23, 1, 0.32, 1) both;
     }
@@ -33,6 +50,12 @@
     }
 }
 
+@keyframes opening-uncovers {
+    from {
+        opacity: 1;
+    }
+}
+
 @keyframes opening-beats {
     0%,
     24%,
```

Create `components/openings/parts/Bow.tsx`:

```tsx
import { useId } from 'react';

import { mixColors } from '@/lib/contrast';
import type { OpeningLook } from '@/lib/openings/openingLook';
import { cn } from '@/lib/utils';

// The ribbon's satin, from the theme's line colour.
function satin({ line, dark }: OpeningLook) {
    const ribbon = mixColors(line, '#FFFFFF', 0.12);
    return { ribbon, light: mixColors(ribbon, '#FFFFFF', 0.55), shade: mixColors(ribbon, dark, 0.5), deep: mixColors(ribbon, dark, 0.85) };
}

type RibbonProps = { look: OpeningLook; part: string; className: string; top: number; width: number };

// Half of the ribbon across the screen, with its middle at top.
export function Ribbon({ look, part, className, top, width }: RibbonProps) {
    const { ribbon, light, shade } = satin(look);
    return (
        <div
            data-part={part}
            className={cn('absolute w-1/2', className)}
            style={{
                top: top - width / 2,
                height: width,
                background: `linear-gradient(${shade}, ${ribbon} 22%, ${light} 46%, ${ribbon} 74%, ${shade})`,
                boxShadow: `0 5px 10px -3px ${look.dark}66`,
            }}
        />
    );
}

type Fills = { loop: string; tail: string; shade: string; deep: string };

function Loop({ fills }: { fills: Fills }) {
    return (
        <>
            <path d="M2-9C-26-52-92-70-112-42C-126-20-112 24-88 31C-60 38-22 18 2 10Z" fill={fills.loop} />
            <path d="M-24-3C-48-33-86-46-97-30C-104-14-96 10-82 14C-62 18-42 8-24 3Z" fill={fills.deep} />
            <path d="M-24-3C-48-33-86-46-97-30C-99-25-99-20-98-14C-82-22-50-14-24-3Z" fill={fills.shade} />
            <path d="M-4-7C-34-42-78-56-98-46M-6 7C-36 20-62 26-82 24" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" />
        </>
    );
}

function Tail({ fills }: { fills: Fills }) {
    return (
        <>
            <path d="M-7 4C-20 36-40 66-70 100L-47 103L-39 124C-16 84 0 44 8 8Z" fill={fills.tail} />
            <path d="M-1 10C-12 44-30 78-52 104" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="1.4" />
        </>
    );
}

// The bow: two tails, two loops and the knot, each a part that moves by itself around the bow's middle.
export function Bow({ look }: { look: OpeningLook }) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const { ribbon, light, shade, deep } = satin(look);
    const fills = { loop: `url(#${id}loop)`, tail: `url(#${id}tail)`, shade, deep };
    const shine = (
        <>
            <stop stopColor={shade} />
            <stop offset=".3" stopColor={ribbon} />
            <stop offset=".52" stopColor={light} />
            <stop offset=".78" stopColor={ribbon} />
            <stop offset="1" stopColor={shade} />
        </>
    );

    return (
        <svg viewBox="-130 -130 260 260">
            <defs>
                <linearGradient id={`${id}loop`} x1=".2" y1="0" x2=".5" y2="1">
                    {shine}
                </linearGradient>
                <linearGradient id={`${id}tail`} x1="0" y1=".3" x2="1" y2=".6">
                    {shine}
                </linearGradient>
                <linearGradient id={`${id}knot`} x2="1" y2=".25">
                    {shine}
                </linearGradient>
            </defs>
            {/* Tails */}
            <g data-part="tailLeft">
                <Tail fills={fills} />
            </g>
            <g data-part="tailRight">
                <g transform="scale(-1 1)">
                    <Tail fills={fills} />
                </g>
            </g>
            {/* Loops */}
            <g data-part="loopLeft">
                <Loop fills={fills} />
            </g>
            <g data-part="loopRight">
                <g transform="scale(-1 1)">
                    <Loop fills={fills} />
                </g>
            </g>
            {/* Knot */}
            <g data-part="knot">
                <path d="M-17-15Q0-21 17-15Q23 0 17 17Q0 23-17 17Q-23 0-17-15Z" fill={`url(#${id}knot)`} />
                <path d="M-9-14Q-13 0-8 16M6-15Q11 1 7 16" fill="none" stroke={deep} strokeOpacity=".5" strokeWidth="1.3" />
            </g>
        </svg>
    );
}
```

Create `components/openings/DoorsOpening.tsx`:

```tsx
'use client';

import { type CSSProperties, useId, useMemo } from 'react';

import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { WaxSeal } from '@/components/openings/parts/WaxSeal';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { mixColors } from '@/lib/contrast';
import { type DoorsLayout, doorsLayout, doorsTimeline, panelPath } from '@/lib/openings/doors';
import type { OpeningProps } from '@/lib/openings/opening';
import { liningOf, type OpeningLook } from '@/lib/openings/openingLook';

type DoorProps = { look: OpeningLook; layout: DoorsLayout; side: 'left' | 'right' };

// One door: its paper with the theme's picture faintly on it, and two raised panels.
function Door({ look, layout, side }: DoorProps) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const { half, screen, panels, wide } = layout;
    const left = side === 'left';
    const from = left ? 0 : half;
    const picture = liningOf(look, wide);
    const edge = { stroke: look.dark, fill: 'none' };
    const light = { stroke: '#fff', fill: 'none' };

    return (
        <svg viewBox={`${from} 0 ${half} ${screen.height}`} preserveAspectRatio="none" style={{ overflow: 'hidden' }}>
            <defs>
                <linearGradient id={`${id}shade`} x1={left ? 0 : 1} x2={left ? 1 : 0}>
                    <stop stopColor={mixColors(look.paper, look.side, 0.5)} />
                    <stop offset=".12" stopColor={look.low} />
                    <stop offset=".86" stopColor={look.paper} />
                    <stop offset="1" stopColor={mixColors(look.side, look.dark, 0.16)} />
                </linearGradient>
            </defs>
            <rect width={screen.width} height={screen.height} fill={look.paper} />
            {picture && <image href={picture} width={screen.width} height={screen.height} preserveAspectRatio="xMidYMid slice" opacity=".5" />}
            <rect x={from} width={half} height={screen.height} fill={`url(#${id}shade)`} opacity=".62" />
            {/* Panels, each a double line in shade and light */}
            {panels[side].map((panel) => (
                <g key={panel.y}>
                    <path d={panelPath(panel, 0)} fill={look.dark} fillOpacity=".05" stroke={look.dark} strokeOpacity=".35" strokeWidth="1.4" />
                    <path d={panelPath(panel, 0)} transform="translate(1.6 1.8)" {...light} strokeOpacity=".85" strokeWidth="1.4" />
                    <path d={panelPath(panel, 9)} {...edge} strokeOpacity=".22" />
                    <path d={panelPath(panel, 9)} transform="translate(1.2 1.3)" {...light} strokeOpacity=".7" />
                </g>
            ))}
            {/* Where the doors meet */}
            <rect x={left ? half - 1 : half} width="1" height={screen.height} fillOpacity=".27" />
        </svg>
    );
}

const hinge = (side: 'left' | 'right', half: number): CSSProperties => ({
    [side]: 0,
    width: half,
    perspective: 1600,
    perspectiveOrigin: side === 'left' ? '100% 50%' : '0 50%',
});

// Two panelled doors with the seal between them. They swing open onto the invitation itself.
export function DoorsOpening({ look, mark, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => doorsLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, doorsTimeline);
    const { half } = layout;

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* Light behind them: hides the page until they open */}
            <div data-part="light" className="absolute inset-0" style={{ background: look.low }} />

            <div className="opening-press absolute inset-0">
                <div className={hint ? 'opening-arrives absolute inset-0' : 'absolute inset-0'}>
                    {/* Left door */}
                    <div className="absolute inset-y-0" style={hinge('left', half)}>
                        <div data-part="doorLeft" className="opening-picture absolute inset-0 origin-left backface-hidden">
                            <Door look={look} layout={layout} side="left" />
                        </div>
                    </div>

                    {/* Right door, which carries the seal */}
                    <div className="absolute inset-y-0" style={hinge('right', half)}>
                        <div data-part="doorRight" className="opening-picture absolute inset-0 origin-right backface-hidden">
                            <Door look={look} layout={layout} side="right" />
                            <WaxSeal look={look} mark={mark} size={layout.seal} left="0" top="50%" />
                        </div>
                    </div>
                </div>

                {/* Tap to open */}
                <OpeningHint look={look} top={layout.hint} className="shadow-sm">
                    {hint}
                </OpeningHint>
            </div>
        </div>
    );
}
```

Create `components/openings/BowOpening.tsx`:

```tsx
'use client';

import { useMemo } from 'react';

import { Bow, Ribbon } from '@/components/openings/parts/Bow';
import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { OpeningTitle } from '@/components/openings/parts/OpeningTitle';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { bowLayout, bowTimeline } from '@/lib/openings/bow';
import type { OpeningProps } from '@/lib/openings/opening';
import { pageStyle } from '@/lib/openings/openingLook';

// A cover tied with a ribbon. The bow unties, the ribbon slides off and the cover lifts away.
export function BowOpening({ look, title, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => bowLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, bowTimeline);
    const { wide, ribbon, bow, title: name } = layout;

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* Hides the page while the cover arrives */}
            <div data-part="base" className="absolute inset-0" style={pageStyle(look, wide)} />

            <div className="opening-press absolute inset-0">
                <div className={hint ? 'opening-arrives absolute inset-0' : 'absolute inset-0'}>
                    {/* Cover: the page's own background, with the title */}
                    <div data-part="cover" className="absolute inset-0 shadow-[0_10px_30px_#0005]" style={pageStyle(look, wide)}>
                        <OpeningTitle
                            title={title}
                            stacked={!wide}
                            size={name.size}
                            box={name}
                            font={look.titleFont}
                            className="absolute inset-x-[6%] -translate-y-1/2"
                            style={{ top: name.top, color: look.pageInk }}
                        />
                    </div>

                    {/* Ribbon, in two halves that slide apart */}
                    <Ribbon look={look} part="ribbonLeft" className="left-0" top={ribbon.top} width={ribbon.width} />
                    <Ribbon look={look} part="ribbonRight" className="right-0" top={ribbon.top} width={ribbon.width} />

                    {/* Bow */}
                    <div className="opening-picture absolute left-1/2 -translate-1/2" style={{ top: ribbon.top, width: bow, height: bow }}>
                        <Bow look={look} />
                    </div>
                </div>

                {/* Tap to open */}
                <OpeningHint look={look} top={layout.hint} className="shadow-sm">
                    {hint}
                </OpeningHint>
            </div>
        </div>
    );
}
```

Create `components/openings/GlassOpening.tsx`:

```tsx
'use client';

import { useMemo } from 'react';

import { Mark } from '@/components/openings/parts/Mark';
import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { glassLayout, glassTimeline } from '@/lib/openings/glass';
import { isWide, type OpeningProps } from '@/lib/openings/opening';
import { pageStyle } from '@/lib/openings/openingLook';
import { cn } from '@/lib/utils';

// Frosted glass over the invitation itself. It clears from the spot the guest tapped.
export function GlassOpening({ look, mark, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => glassLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, () => glassTimeline(layout, tap ?? { x: size.width / 2, y: size.height / 2 }));

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* Frosted glass */}
            <div data-part="glass" className="opening-frost absolute inset-0" />

            {/* Hides the page while the glass arrives. Over the glass, not around it: see .opening-frost */}
            <div className={cn('absolute inset-0 opacity-0', hint && 'opening-uncovers')} style={pageStyle(look, isWide(size))} />

            {/* Initials, heart or star */}
            <div
                data-part="mark"
                className="opening-picture absolute top-1/2 left-1/2 -translate-1/2"
                style={{ width: layout.mark, height: layout.mark }}
            >
                <svg viewBox="0 0 100 100">
                    <Mark mark={mark} font={look.titleFont} fill={look.glassInk} />
                </svg>
            </div>

            {/* Tap to open */}
            <OpeningHint look={look} top={layout.hint} className="shadow-sm">
                {hint}
            </OpeningHint>
        </div>
    );
}
```

Change `lib/openings/registry.ts`:

```diff
--- a/lib/openings/registry.ts
+++ b/lib/openings/registry.ts
@@ -4,4 +4,7 @@ import type { OpeningId } from '@/lib/openings/openings';
 // Each opening's code, loaded only for an event that has it.
 export const OPENINGS: Record<OpeningId, () => Promise<OpeningComponent>> = {
     envelope: () => import('@/components/openings/EnvelopeOpening').then((module) => module.EnvelopeOpening),
+    doors: () => import('@/components/openings/DoorsOpening').then((module) => module.DoorsOpening),
+    bow: () => import('@/components/openings/BowOpening').then((module) => module.BowOpening),
+    glass: () => import('@/components/openings/GlassOpening').then((module) => module.GlassOpening),
 };
```

Create `components/openings/DoorsOpening.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { DoorsOpening } from '@/components/openings/DoorsOpening';

const meta = {
    title: 'Feed/Openings/Doors',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: DoorsOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The doors on their way open, with the light behind them.
export const HalfOpen: Story = { args: { at: 900 } };

export const Finished: Story = { args: { at: 5000 } };

export const DarkTheme: Story = { args: { look: DARK_LOOK } };

// No theme: the app's own look, and a star.
export const NoThemeStar: Story = { args: { look: defaultLook('birthday'), title: 'Τα τριάντα της Ελένης', eventType: 'BIRTHDAY' } };
```

Create `components/openings/BowOpening.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { BowOpening } from '@/components/openings/BowOpening';

const meta = {
    title: 'Feed/Openings/Bow',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: BowOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The bow has untied and the ribbon slides off.
export const RibbonLeaves: Story = { args: { at: 1150 } };

export const Finished: Story = { args: { at: 5000 } };

export const DarkTheme: Story = { args: { look: DARK_LOOK } };

// No theme: the app's own look, and a star.
export const NoThemeStar: Story = { args: { look: defaultLook('birthday'), title: 'Τα τριάντα της Ελένης', eventType: 'BIRTHDAY' } };
```

Create `components/openings/GlassOpening.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DARK_LOOK, defaultLook, OpeningStage, PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { GlassOpening } from '@/components/openings/GlassOpening';

const meta = {
    title: 'Feed/Openings/Glass',
    component: OpeningStage,
    parameters: { layout: 'fullscreen' },
    args: { Component: GlassOpening, look: PAINTED_LOOK, onEnd: fn() },
} satisfies Meta<typeof OpeningStage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

// The clear part grows from the spot the guest tapped.
export const Clears: Story = { args: { at: 900, tap: { x: 0.35, y: 0.6 } } };

export const Finished: Story = { args: { at: 5000 } };

export const DarkTheme: Story = { args: { look: DARK_LOOK } };

// No theme: the app's own look, and a star.
export const NoThemeStar: Story = { args: { look: defaultLook('birthday'), title: 'Τα τριάντα της Ελένης', eventType: 'BIRTHDAY' } };
```

- [ ] **Step 2: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/openings/openings.ts components/openings/parts/Bow.tsx components/openings/DoorsOpening.tsx components/openings/BowOpening.tsx components/openings/GlassOpening.tsx lib/openings/registry.ts components/openings/DoorsOpening.stories.tsx components/openings/BowOpening.stories.tsx components/openings/GlassOpening.stories.tsx`
Expected: no output from either.

- [ ] **Step 3: Look at it**

Run `npx storybook dev -p 6107 --ci --no-open` and open Feed/Openings/Doors, Bow and Glass at 375 and 1280 px, in Greek and English.
Expected: the seal stays on one door, the title under the bow reads well on the dark theme, and the glass is really blurred (not just white) and clears from the tapped spot.
Stop Storybook afterwards.

- [ ] **Step 4: Commit**

```bash
git add lib/openings/openings.ts messages/en.json messages/el.json components/openings/openings.css components/openings/parts/Bow.tsx components/openings/DoorsOpening.tsx components/openings/BowOpening.tsx components/openings/GlassOpening.tsx lib/openings/registry.ts components/openings/DoorsOpening.stories.tsx components/openings/BowOpening.stories.tsx components/openings/GlassOpening.stories.tsx
git commit -m "KAN-350: Doors, bow and glass" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 16: Check it and open the PR

- [ ] **Step 1: Run every check**

These don't depend on each other: run the first three at the same time, then the build alone, because it needs the memory.

```bash
npx tsc --noEmit
npx eslint .
npx vitest run
NODE_OPTIONS=--max-old-space-size=9000 npx next build --webpack
```

Expected: no errors, all tests pass, the build finishes. If a dev server ran, `git checkout -- AGENTS.md`.

- [ ] **Step 2: Ask the owner, then push and open the PR into `staging`**

```bash
git push -u origin HEAD
gh pr create --base staging --title "KAN-350: Openings: doors, bow and glass" --body-file - <<'EOF'
Three more openings next to the envelope: doors, a bow and frosted glass, drawn in the event's own colours. No host can pick them yet; that is the next PR of the epic.

Checked: tsc, eslint, vitest, build, and the stories at 375 and 1280 px. SEO: no new route, no metadata changed.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
```

- [ ] **Step 3: Wait for the owner on the visual check**

New stories always make `visual-regression` red. Send the owner the report link. Never tick the box. Then follow the `landing-a-pr-on-staging` skill.

## KAN-351: the host's choices and Preview

### Task 17: Branch

KAN-350 must be merged into `staging` first.

- [ ] **Step 1: Start a branch from the latest staging, in the same worktree**

```bash
cd /c/Users/User/WebstormProjects/storywall/.claude/worktrees/invitation-openings
git fetch origin
git status --short
git switch -c claude/kan-351-opening-choices origin/staging
node .claude/skills/starting-work-in-a-worktree/scripts/setup-worktree.mjs
```

Expected: `git status` prints nothing, and the script finds the branch up to date and `node_modules` in place.

### Task 18: Holding a choice

A pick is an edit of the held layout like any other, so Save and undo already work with it.

**Files:**
- Test: `lib/feedEditTheme.test.ts`
- Modify: `lib/openings/openings.ts`
- Modify: `lib/feedEditTheme.ts`

- [ ] **Step 1: Write the failing tests**

Change `lib/feedEditTheme.test.ts`:

```diff
--- a/lib/feedEditTheme.test.ts
+++ b/lib/feedEditTheme.test.ts
@@ -2,7 +2,7 @@ import { produce } from 'immer';
 import { describe, expect, it } from 'vitest';
 
 import type { ThemePresetDto } from '@/lib/api/types';
-import { presetAsEventTheme, replaceFeedDocument, setFeedBackground } from '@/lib/feedEditTheme';
+import { presetAsEventTheme, replaceFeedDocument, setFeedBackground, setFeedOpening } from '@/lib/feedEditTheme';
 import { defaultFeedLayout } from '@/lib/feedLayout';
 
 const preset: ThemePresetDto = {
@@ -32,6 +32,12 @@ describe('feedEditTheme', () => {
         expect('backgroundColor' in produce(set, setFeedBackground(undefined)).overrides).toBe(false);
     });
 
+    it('sets how the invitation opens', () => {
+        const set = produce(defaultFeedLayout(), setFeedOpening('doors'));
+        expect(set.overrides.opening).toBe('doors');
+        expect(produce(set, setFeedOpening('none')).overrides.opening).toBe('none');
+    });
+
     it('replaces the theme id, overrides and sections', () => {
         const next = { ...defaultFeedLayout(), themeId: 'rose', overrides: {}, sections: defaultFeedLayout().sections.slice(0, 1) };
         const current = { ...defaultFeedLayout(), overrides: { backgroundColor: '#F5E6D3' } };
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/feedEditTheme.test.ts`
Expected: FAIL: `setFeedOpening` is not a function.

- [ ] **Step 3: Write the code**

Change `lib/openings/openings.ts`:

```diff
--- a/lib/openings/openings.ts
+++ b/lib/openings/openings.ts
@@ -5,6 +5,9 @@ export type OpeningId = (typeof OPENING_IDS)[number];
 
 // What a layout saves when its host wants none.
 export const NO_OPENING = 'none';
+// What a host picks from, in this order.
+export type OpeningChoice = OpeningId | typeof NO_OPENING;
+export const OPENING_CHOICES: OpeningChoice[] = [...OPENING_IDS, NO_OPENING];
 export const DEFAULT_OPENING: OpeningId = 'envelope';
 
 // Events created from this moment on arrive in an envelope. Move it to the release day in the release, with
```

Change `lib/feedEditTheme.ts`:

```diff
--- a/lib/feedEditTheme.ts
+++ b/lib/feedEditTheme.ts
@@ -3,6 +3,7 @@ import type { Draft } from 'immer';
 import type { EventThemeDto, ThemePresetDto } from '@/lib/api/types';
 import type { InvitationDocument } from '@/lib/invitation/document';
 import type { EditorHeld } from '@/lib/invitation/editorStore';
+import type { OpeningChoice } from '@/lib/openings/openings';
 
 // A wall preset picked in edit mode, written to the event on Save. presetId null: "No theme".
 export type HeldWall = { presetId: string | null; theme: EventThemeDto | null };
@@ -46,6 +47,13 @@ export function replaceFeedDocument(next: InvitationDocument) {
     };
 }
 
+// How the invitation opens: one of the openings, or none.
+export function setFeedOpening(choice: OpeningChoice) {
+    return (draft: Draft<InvitationDocument>) => {
+        draft.overrides.opening = choice;
+    };
+}
+
 // The feed's one background colour; undefined goes back to the theme's backgrounds.
 export function setFeedBackground(color: string | undefined) {
     return (draft: Draft<InvitationDocument>) => {
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/feedEditTheme.test.ts`
Expected: PASS, 4 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/feedEditTheme.test.ts lib/openings/openings.ts lib/feedEditTheme.ts`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/feedEditTheme.test.ts lib/openings/openings.ts lib/feedEditTheme.ts
git commit -m "KAN-351: Hold the host's opening until Save" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 19: The picker

Five small pictures in the event's own colours: the real openings, closed and scaled down. Arrow keys move the pick with `useRadioGroupKeys`, as in the other pickers. Preview is hidden for "No opening".

**Files:**
- Test: `components/feed/edit/FeedOpeningPicker.test.tsx`
- Modify: `messages/en.json`
- Modify: `messages/el.json`
- Modify: `hooks/useRadioGroupKeys.ts`
- Create: `hooks/useOpeningComponents.ts`
- Create: `components/feed/edit/FeedOpeningCard.tsx`
- Create: `components/feed/edit/FeedOpeningPicker.tsx`
- Modify: `components/openings/__fixtures__/OpeningStage.tsx`
- Create: `components/feed/edit/FeedOpeningPicker.stories.tsx`

- [ ] **Step 1: Write the failing tests**

Create `components/feed/edit/FeedOpeningPicker.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type FeedOpeningChoices, FeedOpeningPicker } from '@/components/feed/edit/FeedOpeningPicker';
import { feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { INVITATION_SCHEMA_VERSION, type InvitationDocument } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import { openingLook } from '@/lib/openings/openingLook';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const document: InvitationDocument = { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 'theme-1', overrides: {}, sections: [] };
const look = openingLook({
    ctx: buildRenderContext(document, SAMPLE_THEME, () => undefined),
    backdrop: feedPageBackdrop(document, SAMPLE_THEME, () => undefined),
    pageBackground: null,
    defaultLook: null,
});

function renderPicker(choices: Partial<FeedOpeningChoices> = {}) {
    const props: FeedOpeningChoices = {
        value: 'envelope',
        look,
        words: { title: 'Μαρία & Γιώργος', mark: { kind: 'heart' }, date: null },
        disabled: false,
        returned: false,
        onPick: vi.fn(),
        onPreview: vi.fn(),
        onReturned: vi.fn(),
        ...choices,
    };
    render(<FeedOpeningPicker {...props} />);
    return props;
}

const radio = (name: string) => screen.getByRole('radio', { name });

describe('FeedOpeningPicker', () => {
    it('offers the four openings and none, and sends a pick', async () => {
        const { onPick } = renderPicker();
        expect(screen.getByRole('radiogroup', { name: 'heading' })).toBeInTheDocument();
        expect(screen.getAllByRole('radio').map((card) => card.getAttribute('aria-label'))).toEqual([
            'names.envelope',
            'names.doors',
            'names.bow',
            'names.glass',
            'none',
        ]);
        expect(radio('names.envelope')).toBeChecked();
        fireEvent.click(radio('none'));
        expect(onPick).toHaveBeenCalledWith('none');
        // Each card draws its opening once that has loaded.
        await vi.waitFor(() => expect(radio('names.doors').querySelector('[data-part="doorLeft"]')).not.toBeNull());
        expect(radio('none').querySelector('[data-part]')).toBeNull();
    });

    it('moves with the arrow keys, from one tab stop', () => {
        const { onPick } = renderPicker({ value: 'doors' });
        expect(screen.getAllByRole('radio').filter((card) => card.tabIndex === 0)).toEqual([radio('names.doors')]);
        fireEvent.keyDown(radio('names.doors'), { key: 'ArrowRight' });
        expect(onPick).toHaveBeenCalledWith('bow');
        expect(radio('names.bow')).toHaveFocus();
    });

    it('previews the opening picked, and has nothing to preview without one', () => {
        const { onPreview } = renderPicker();
        fireEvent.click(screen.getByRole('button', { name: 'preview' }));
        expect(onPreview).toHaveBeenCalledOnce();
        cleanup();
        renderPicker({ value: 'none' });
        expect(screen.queryByRole('button', { name: 'preview' })).toBeNull();
    });

    it('puts a host back from Preview on its button', () => {
        const { onReturned } = renderPicker({ returned: true });
        expect(screen.getByRole('button', { name: 'preview' })).toHaveFocus();
        expect(onReturned).toHaveBeenCalledOnce();
    });

    it('waits while a theme loads or Save runs', () => {
        renderPicker({ disabled: true });
        expect(radio('names.bow')).toHaveAttribute('aria-disabled', 'true');
        expect(screen.getByRole('button', { name: 'preview' })).toBeDisabled();
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run components/feed/edit/FeedOpeningPicker.test.tsx`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Change `messages/en.json`:

```diff
--- a/messages/en.json
+++ b/messages/en.json
@@ -6920,7 +6920,10 @@
             "doors": "Doors",
             "bow": "Bow",
             "glass": "Glass"
-        }
+        },
+        "heading": "Opening",
+        "none": "No opening",
+        "preview": "Preview"
     },
     "FeedModuleBlocks": {
         "galleryUpload": "Upload photos",
```

Change `messages/el.json`:

```diff
--- a/messages/el.json
+++ b/messages/el.json
@@ -7049,7 +7049,10 @@
             "doors": "Πόρτες",
             "bow": "Φιόγκος",
             "glass": "Τζάμι"
-        }
+        },
+        "heading": "Άνοιγμα",
+        "none": "Χωρίς άνοιγμα",
+        "preview": "Προεπισκόπηση"
     },
     "FeedModuleBlocks": {
         "galleryUpload": "Ανεβάστε φωτογραφίες",
```

Change `hooks/useRadioGroupKeys.ts`:

```diff
--- a/hooks/useRadioGroupKeys.ts
+++ b/hooks/useRadioGroupKeys.ts
@@ -6,13 +6,13 @@ const STEP_BY_KEY: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, Arrow
 
 // Arrow keys move the selection inside a role="radiogroup" of buttons and carry
 // focus with it, as a native radio group does. Each button needs data-radio-id.
-export function useRadioGroupKeys(ids: string[], value: string | null, onChangeAction: (id: string) => void) {
+export function useRadioGroupKeys<Id extends string>(ids: Id[], value: Id | null, onChangeAction: (id: Id) => void) {
     return (event: KeyboardEvent<HTMLElement>) => {
         const step = STEP_BY_KEY[event.key];
         if (!step || ids.length < 2) return;
         event.preventDefault();
 
-        const current = Math.max(0, ids.indexOf(value ?? ''));
+        const current = value === null ? 0 : Math.max(0, ids.indexOf(value));
         const next = ids[(current + step + ids.length) % ids.length];
         onChangeAction(next);
         event.currentTarget.querySelector<HTMLElement>(`[data-radio-id="${next}"]`)?.focus();
```

Create `hooks/useOpeningComponents.ts`:

```ts
'use client';

import { useEffect, useState } from 'react';

import type { OpeningComponent } from '@/lib/openings/opening';
import { OPENING_IDS, type OpeningId } from '@/lib/openings/openings';
import { OPENINGS } from '@/lib/openings/registry';

type OpeningComponents = Partial<Record<OpeningId, OpeningComponent>>;

// Every opening, for the host's choices: each is here once its code has loaded.
export function useOpeningComponents(): OpeningComponents {
    const [components, setComponents] = useState<OpeningComponents>({});

    useEffect(() => {
        let left = false;
        for (const id of OPENING_IDS) {
            // One that doesn't load keeps its card, without the picture.
            OPENINGS[id]().then(
                (Component) => !left && setComponents((current) => ({ ...current, [id]: Component })),
                () => undefined,
            );
        }
        return () => {
            left = true;
        };
    }, []);

    return components;
}
```

Create `components/feed/edit/FeedOpeningCard.tsx`:

```tsx
'use client';

import { Check } from 'lucide-react';

import { InvitationCopy } from '@/components/openings/parts/InvitationCopy';
import type { OpeningComponent, OpeningWords } from '@/lib/openings/opening';
import type { OpeningLook } from '@/lib/openings/openingLook';
import type { OpeningChoice } from '@/lib/openings/openings';
import { cn } from '@/lib/utils';

// The phone a card shows, made small by --still.
const PHONE = { width: 360, height: 640 };
const STILL = { width: `calc(${PHONE.width}px * var(--still))`, height: `calc(${PHONE.height}px * var(--still))` };
const nothing = () => undefined;

type FeedOpeningCardProps = {
    choice: OpeningChoice;
    label: string;
    selected: boolean;
    disabled: boolean;
    look: OpeningLook;
    words: OpeningWords;
    // Null for "No opening", and until the opening has loaded.
    Component: OpeningComponent | null;
    onPick: (choice: OpeningChoice) => void;
};

// One radio of the openings: the opening itself, closed, in the event's own colours, over the invitation. "Disabled" is
// aria-disabled, as on the theme cards, so the focus stays where it is.
export function FeedOpeningCard({ choice, label, selected, disabled, look, words, Component, onPick }: FeedOpeningCardProps) {
    function handleClick() {
        onPick(choice);
    }

    return (
        <button
            type="button"
            role="radio"
            aria-label={label}
            aria-checked={selected}
            aria-disabled={disabled}
            tabIndex={selected ? 0 : -1}
            data-radio-id={choice}
            onClick={handleClick}
            className={cn(
                'flex min-w-0 flex-col gap-1 rounded-xl bg-white p-1 pb-1.5 transition aria-disabled:cursor-not-allowed',
                selected ? 'ring-2 ring-primary' : 'ring-1 ring-border hover:ring-primary/40',
                disabled && !selected && 'opacity-60',
            )}
        >
            {/* Picture */}
            <span aria-hidden="true" className="relative block overflow-hidden rounded-lg" style={STILL}>
                <span inert className="absolute top-0 left-0 block origin-top-left scale-(--still)" style={PHONE}>
                    <InvitationCopy look={look} size={PHONE} middle={PHONE.height * 0.44} title={words.title} date={words.date} />
                    {Component && <Component {...words} look={look} size={PHONE} hint={null} tap={null} onEnd={nothing} />}
                </span>
                {selected && (
                    <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                        <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                )}
            </span>
            {/* Name */}
            <span className="text-center text-xs/tight text-balance text-ink-muted" style={{ width: STILL.width }}>
                {label}
            </span>
        </button>
    );
}
```

Create `components/feed/edit/FeedOpeningPicker.tsx`:

```tsx
'use client';

import '@/components/openings/openings.css';

import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';

import { FeedOpeningCard } from '@/components/feed/edit/FeedOpeningCard';
import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';
import { useOpeningComponents } from '@/hooks/useOpeningComponents';
import { useRadioGroupKeys } from '@/hooks/useRadioGroupKeys';
import type { OpeningWords } from '@/lib/openings/opening';
import type { OpeningLook } from '@/lib/openings/openingLook';
import { NO_OPENING, OPENING_CHOICES, type OpeningChoice } from '@/lib/openings/openings';
import { cn } from '@/lib/utils';

export type FeedOpeningChoices = {
    value: OpeningChoice;
    look: OpeningLook;
    words: OpeningWords;
    // While a theme loads or Save runs.
    disabled: boolean;
    // The host is back from Preview, whose button takes the focus.
    returned: boolean;
    onPick: (choice: OpeningChoice) => void;
    onPreview: () => void;
    onReturned: () => void;
};

// The Theme sheet's Opening: the openings and none, each as it looks on this event, and Preview for the one picked.
export function FeedOpeningPicker({ value, look, words, disabled, returned, onPick, onPreview, onReturned }: FeedOpeningChoices) {
    const t = useTranslations('InvitationOpening');
    const headingId = useId();
    const components = useOpeningComponents();
    const onKeyDown = useRadioGroupKeys(OPENING_CHOICES, value, onPick);
    const previewRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!returned) return;
        previewRef.current?.focus();
        onReturned();
    }, [returned, onReturned]);

    return (
        <section className="flex flex-col gap-3">
            <h3 id={headingId} className="text-[13px] leading-tight font-medium">
                {t('heading')}
            </h3>

            {/* Choices */}
            <div
                role="radiogroup"
                aria-labelledby={headingId}
                onKeyDown={onKeyDown}
                className={cn('grid grid-cols-3 justify-items-center gap-y-3 [--still:0.24] lg:[--still:0.19]', INVITATION_FONT_CLASSES)}
            >
                {OPENING_CHOICES.map((choice) => (
                    <FeedOpeningCard
                        key={choice}
                        choice={choice}
                        label={choice === NO_OPENING ? t('none') : t(`names.${choice}`)}
                        selected={choice === value}
                        disabled={disabled}
                        look={look}
                        words={words}
                        Component={(choice !== NO_OPENING && components[choice]) || null}
                        onPick={onPick}
                    />
                ))}
            </div>

            {/* Preview */}
            {value !== NO_OPENING && (
                <button
                    ref={previewRef}
                    type="button"
                    disabled={disabled}
                    onClick={onPreview}
                    className="min-h-11 rounded-lg bg-(--smd-editor-control) px-3 text-[13px] text-(--smd-editor-text) transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-60"
                >
                    {t('preview')}
                </button>
            )}
        </section>
    );
}
```

Change `components/openings/__fixtures__/OpeningStage.tsx`:

```diff
--- a/components/openings/__fixtures__/OpeningStage.tsx
+++ b/components/openings/__fixtures__/OpeningStage.tsx
@@ -49,11 +49,19 @@ export function defaultLook(name: DefaultLookName): OpeningLook {
     });
 }
 
+type StoryEventType = 'WEDDING' | 'BAPTISM' | 'BIRTHDAY';
+
+// What an opening writes, for a day in August.
+export function storyWords(locale: string, title = 'Μαρία & Γιώργος', eventType: StoryEventType = 'WEDDING') {
+    const event = { title, eventType, schedule: { startAt: '2027-08-29T15:00:00Z', timezone: 'Europe/Athens' }, sessions: [] };
+    return openingWords(event as unknown as Parameters<typeof openingWords>[0], locale);
+}
+
 export type OpeningStageProps = {
     Component: OpeningComponent;
     look: OpeningLook;
     title?: string;
-    eventType?: 'WEDDING' | 'BAPTISM' | 'BIRTHDAY';
+    eventType?: StoryEventType;
     // The moment of the movement to stop at, in milliseconds; closed without one.
     at?: number;
     // Where the guest tapped, as parts of the screen.
@@ -64,12 +72,11 @@ export type OpeningStageProps = {
 const MIDDLE = { x: 0.5, y: 0.5 };
 
 // An opening by itself on the whole screen, closed or stopped at one moment.
-export function OpeningStage({ Component, look, title = 'Μαρία & Γιώργος', eventType = 'WEDDING', at, tap = MIDDLE, onEnd }: OpeningStageProps) {
+export function OpeningStage({ Component, look, title, eventType, at, tap = MIDDLE, onEnd }: OpeningStageProps) {
     const t = useTranslations('InvitationOpening');
     const locale = useLocale();
     const size = useWindowSize();
-    const event = { title, eventType, schedule: { startAt: '2027-08-29T15:00:00Z', timezone: 'Europe/Athens' }, sessions: [] };
-    const words = openingWords(event as unknown as Parameters<typeof openingWords>[0], locale);
+    const words = storyWords(locale, title, eventType);
 
     return (
         <div className={`opening-root fixed inset-0 overflow-hidden ${INVITATION_FONT_CLASSES}`}>
```

Create `components/feed/edit/FeedOpeningPicker.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { expect, fn, waitFor, within } from 'storybook/test';

import { FeedEditSheetFrame } from '@/components/feed/edit/FeedEditSheetFrame';
import { FeedOpeningPicker } from '@/components/feed/edit/FeedOpeningPicker';
import { DARK_LOOK, defaultLook, PAINTED_LOOK, storyWords } from '@/components/openings/__fixtures__/OpeningStage';
import type { OpeningLook } from '@/lib/openings/openingLook';
import { NO_OPENING, type OpeningChoice } from '@/lib/openings/openings';

type PickerProps = { value: OpeningChoice; look: OpeningLook; isDesktop: boolean; disabled?: boolean };

// The openings by themselves on edit mode's sheet; a pick marks the one picked.
function Picker({ value, look, isDesktop, disabled = false }: PickerProps) {
    const t = useTranslations('ManagePage.sections');
    const locale = useLocale();
    const [picked, setPicked] = useState(value);
    return (
        <FeedEditSheetFrame open title={t('theme')} isDesktop={isDesktop} onClose={fn()}>
            <FeedOpeningPicker
                value={picked}
                look={look}
                words={storyWords(locale)}
                disabled={disabled}
                returned={false}
                onPick={setPicked}
                onPreview={fn()}
                onReturned={fn()}
            />
        </FeedEditSheetFrame>
    );
}

const meta = {
    title: 'Feed/Edit/FeedOpeningPicker',
    component: Picker,
    parameters: { layout: 'fullscreen' },
    args: { value: 'envelope', look: PAINTED_LOOK, isDesktop: true },
    // Every opening has loaded and is drawn.
    play: async ({ canvasElement }) => {
        const page = within(canvasElement.ownerDocument.body);
        const cards = await page.findAllByRole('radio');
        await waitFor(() => expect(cards.filter((card) => card.querySelector('[data-part]'))).toHaveLength(4));
    },
} satisfies Meta<typeof Picker>;

export default meta;
type Story = StoryObj<typeof meta>;

const mobile = { viewport: { value: 'mobile' } };

export const Envelope: Story = {};

export const EnvelopeMobile: Story = { args: { isDesktop: false }, globals: mobile };

export const DarkTheme: Story = { args: { value: 'bow', look: DARK_LOOK } };

// An event from before the openings, with no theme: nothing to preview.
export const NoOpening: Story = { args: { value: NO_OPENING, look: defaultLook('wedding') } };

export const WaitingMobile: Story = { args: { value: 'glass', isDesktop: false, disabled: true }, globals: mobile };
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run components/feed/edit/FeedOpeningPicker.test.tsx`
Expected: PASS, 5 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint components/feed/edit/FeedOpeningPicker.test.tsx hooks/useRadioGroupKeys.ts hooks/useOpeningComponents.ts components/feed/edit/FeedOpeningCard.tsx components/feed/edit/FeedOpeningPicker.tsx components/openings/__fixtures__/OpeningStage.tsx components/feed/edit/FeedOpeningPicker.stories.tsx`
Expected: no output from either.

- [ ] **Step 6: Look at it**

Run `npx storybook dev -p 6107 --ci --no-open` and open Feed/Edit/FeedOpeningPicker at 375 and 1280 px, in Greek and English.
Expected: five equal cards, the picked one clearly marked, names on one line in Greek at 375 px.
Stop Storybook afterwards.

- [ ] **Step 7: Commit**

```bash
git add components/feed/edit/FeedOpeningPicker.test.tsx messages/en.json messages/el.json hooks/useRadioGroupKeys.ts hooks/useOpeningComponents.ts components/feed/edit/FeedOpeningCard.tsx components/feed/edit/FeedOpeningPicker.tsx components/openings/__fixtures__/OpeningStage.tsx components/feed/edit/FeedOpeningPicker.stories.tsx
git commit -m "KAN-351: Pick an opening from small pictures of them" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 20: Preview

Playing the held choice over the page as guests see it, then back to the same place and the same button. Nothing is marked as seen.

**Files:**
- Test: `lib/scrollContainer.test.ts`
- Test: `hooks/useFeedOpening.test.tsx`
- Modify: `lib/scrollContainer.ts`
- Create: `hooks/useFeedOpeningPreview.ts`
- Create: `hooks/useFeedOpening.ts`
- Modify: `hooks/useOpeningOverlay.ts`
- Modify: `components/openings/OpeningOverlay.tsx`

- [ ] **Step 1: Write the failing tests**

Change `lib/scrollContainer.test.ts`:

```diff
--- a/lib/scrollContainer.test.ts
+++ b/lib/scrollContainer.test.ts
@@ -1,7 +1,7 @@
 // lib/scrollContainer.test.ts
 import { afterEach, describe, expect, it, vi } from 'vitest';
 
-import { scrollAppTo, scrollAppToTop } from '@/lib/scrollContainer';
+import { appScrollTop, scrollAppTo, scrollAppToTop } from '@/lib/scrollContainer';
 
 afterEach(() => {
     document.body.innerHTML = '';
@@ -17,6 +17,7 @@ describe('scrollAppTo', () => {
         scrollAppTo(320);
 
         expect(main.scrollTop).toBe(320);
+        expect(appScrollTop()).toBe(320);
         expect(scrollTo).toHaveBeenCalledWith({ top: 320, behavior: 'instant' });
     });
 });
```

Create `hooks/useFeedOpening.test.tsx`:

```tsx
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedOpening } from '@/hooks/useFeedOpening';
import { useFeedOpeningPreview } from '@/hooks/useFeedOpeningPreview';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import { OPENING_SINCE } from '@/lib/openings/openings';

const { loadPicture } = vi.hoisted(() => ({ loadPicture: vi.fn(() => Promise.resolve()) }));
vi.mock('next-intl', () => ({ useLocale: () => 'el' }));
vi.mock('next/navigation', () => ({ usePathname: () => '/events/event-1/feed' }));
vi.mock('@/lib/openings/loadPicture', () => ({ loadPicture }));

const event = {
    id: 'event-1',
    title: 'Μαρία & Γιώργος',
    eventType: 'WEDDING',
    createdAt: OPENING_SINCE,
    schedule: { startAt: null, timezone: 'Europe/Athens' },
    sessions: [],
} as unknown as EventDetailResponseDto;

function setUp({ createdAt = OPENING_SINCE, saving = false } = {}) {
    const store = createInvitationEditorStore(defaultFeedLayout());
    const saved = () => store.getState().document as InvitationDocument;
    const hook = renderHook(() => {
        const document = saved();
        const preview = useFeedOpeningPreview();
        const view = {
            opening: document.overrides.opening ?? null,
            ctx: CTX,
            backdrop: null,
            pageBackground: '#FFFFFF',
            defaultLook: null,
        };
        const opening = useFeedOpening({
            event: { ...event, createdAt },
            title: 'Μαρία & Νίκος',
            session: { store, saving, switching: false },
            view,
            preview,
        });
        return { ...opening, preview };
    });
    const pick = (choice: Parameters<typeof hook.result.current.choices.onPick>[0]) => {
        act(() => hook.result.current.choices.onPick(choice));
        hook.rerender();
    };
    return { ...hook, store, saved, pick };
}

const CTX = buildRenderContext(defaultFeedLayout(), SAMPLE_THEME, () => undefined);

beforeEach(() => loadPicture.mockClear());

describe('useFeedOpening', () => {
    it("holds the host's pick until Save, and undo takes it back", () => {
        const { result, store, saved, pick, rerender } = setUp();
        expect(result.current.choices.value).toBe('envelope');
        pick('doors');
        expect(result.current.choices.value).toBe('doors');
        expect(saved().overrides.opening).toBe('doors');
        act(() => store.getState().undo());
        rerender();
        expect(result.current.choices.value).toBe('envelope');
        expect(saved().overrides.opening).toBeUndefined();
    });

    it('starts at none for an older event, and leaves the layout alone when nothing changes', () => {
        const { result, saved, pick } = setUp({ createdAt: '2025-01-01T00:00:00Z' });
        expect(result.current.choices.value).toBe('none');
        pick('none');
        expect(saved().overrides.opening).toBeUndefined();
    });

    it('takes no pick while Save runs', () => {
        const { result, saved, pick } = setUp({ saving: true });
        expect(result.current.choices.disabled).toBe(true);
        pick('bow');
        expect(saved().overrides.opening).toBeUndefined();
    });

    it('plays the held opening with the title as typed, remembers nothing, and brings the host back', async () => {
        const { result, pick } = setUp();
        pick('glass');
        expect(result.current.shown).toBeNull();
        act(() => result.current.choices.onPreview());
        await waitFor(() => expect(result.current.shown?.id).toBe('glass'));
        expect(result.current.words.title).toBe('Μαρία & Νίκος');
        expect(result.current.words.mark).toEqual({ kind: 'initials', first: 'Μ', second: 'Ν' });
        act(() => result.current.preview.stop());
        expect(result.current.shown).toBeNull();
        expect(result.current.choices.returned).toBe(true);
        expect(localStorage).toHaveLength(0);
        act(() => result.current.choices.onReturned());
        expect(result.current.choices.returned).toBe(false);
    });
});
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run lib/scrollContainer.test.ts hooks/useFeedOpening.test.tsx`
Expected: FAIL, because the files they import are not there yet.

- [ ] **Step 3: Write the code**

Change `lib/scrollContainer.ts`:

```diff
--- a/lib/scrollContainer.ts
+++ b/lib/scrollContainer.ts
@@ -7,6 +7,11 @@ export function closestScrollContainer(element: HTMLElement | null): HTMLElement
     return (document.scrollingElement as HTMLElement | null) ?? document.documentElement;
 }
 
+// How far down the app's scroll area, or the page itself, is.
+export function appScrollTop(): number {
+    return document.querySelector('main')?.scrollTop || window.scrollY;
+}
+
 // Straight to a place in the app's scroll area and on the page itself (only one of them scrolls), with no movement.
 export function scrollAppTo(top: number): void {
     const main = document.querySelector('main');
```

Create `hooks/useFeedOpeningPreview.ts`:

```ts
'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { appScrollTop, scrollAppTo } from '@/lib/scrollContainer';

// Playing the held opening from the Theme sheet. While it plays, edit mode shows the page as guests see it; then the
// host is back where they were, on the button they pressed.
export function useFeedOpeningPreview() {
    const [step, setStep] = useState<'off' | 'playing' | 'back'>('off');
    const from = useRef(0);

    const play = useCallback(() => {
        from.current = appScrollTop();
        setStep('playing');
    }, []);
    const stop = useCallback(() => setStep('back'), []);
    const settle = useCallback(() => setStep('off'), []);

    // Once edit mode's own page is drawn again, with its height.
    useLayoutEffect(() => {
        if (step === 'back') scrollAppTo(from.current);
    }, [step]);

    return { playing: step === 'playing', returned: step === 'back', play, stop, settle };
}
```

Create `hooks/useFeedOpening.ts`:

```ts
'use client';

import { useLocale } from 'next-intl';
import { useCallback, useMemo } from 'react';

import type { FeedOpeningChoices } from '@/components/feed/edit/FeedOpeningPicker';
import type { FeedEditSession } from '@/hooks/useFeedEditSession';
import type { useFeedOpeningPreview } from '@/hooks/useFeedOpeningPreview';
import type { FeedTopView } from '@/hooks/useFeedTop';
import type { ShownOpening } from '@/hooks/useInvitationOpening';
import { useIsDemoRoute } from '@/hooks/useIsDemoRoute';
import { useReadyOpening } from '@/hooks/useReadyOpening';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { setFeedOpening } from '@/lib/feedEditTheme';
import { openingLook } from '@/lib/openings/openingLook';
import { NO_OPENING, type OpeningChoice, openingOf } from '@/lib/openings/openings';
import { openingWords } from '@/lib/openings/openingWords';

type FeedOpeningInput = {
    event: EventDetailResponseDto;
    // The title as typed, held until Save.
    title: string;
    session: Pick<FeedEditSession, 'store' | 'saving' | 'switching'>;
    view: Pick<FeedTopView, 'opening' | 'ctx' | 'backdrop' | 'pageBackground' | 'defaultLook'>;
    preview: ReturnType<typeof useFeedOpeningPreview>;
};

// The invitation's opening in edit mode: the host's choices in the Theme sheet, held until Save, and playing the one held.
export function useFeedOpening({ event, title, session, view, preview }: FeedOpeningInput) {
    const locale = useLocale();
    const isDemo = useIsDemoRoute();
    const held = openingOf(view.opening, isDemo ? null : event.createdAt);
    const { ctx, backdrop, pageBackground, defaultLook } = view;
    const look = useMemo(() => openingLook({ ctx, backdrop, pageBackground, defaultLook }), [ctx, backdrop, pageBackground, defaultLook]);
    const words = useMemo(() => openingWords({ ...event, title }, locale), [event, title, locale]);

    const { store, saving, switching } = session;
    const disabled = saving || switching;
    const value: OpeningChoice = held ?? NO_OPENING;
    const onPick = useCallback(
        (choice: OpeningChoice) => {
            if (!disabled && choice !== value) store.getState().edit(setFeedOpening(choice));
        },
        [disabled, store, value],
    );

    const { playing, returned, play, stop, settle } = preview;
    // One that can't load leaves the host in the sheet.
    const Component = useReadyOpening(playing ? held : null, look, stop);

    const choices: FeedOpeningChoices = { value, look, words, disabled, returned, onPick, onPreview: play, onReturned: settle };
    return {
        choices,
        words,
        shown: playing && held && Component ? ({ id: held, Component, look } satisfies ShownOpening) : null,
    };
}
```

Change `hooks/useOpeningOverlay.ts`:

```diff
--- a/hooks/useOpeningOverlay.ts
+++ b/hooks/useOpeningOverlay.ts
@@ -13,7 +13,7 @@ const REDUCED_MS = 400;
 
 type OpeningOverlayInput = {
     // The guest opened or skipped it.
-    onSeen: () => void;
+    onSeen?: () => void;
     // It is over: the page takes it away.
     onEnd: () => void;
 };
@@ -48,7 +48,7 @@ export function useOpeningOverlay({ onSeen, onEnd }: OpeningOverlayInput) {
     const open = useCallback(
         ({ detail, clientX, clientY }: MouseEvent) => {
             if (held || leaving) return;
-            onSeen();
+            onSeen?.();
             if (reduced) {
                 leave(REDUCED_MS);
                 return;
@@ -60,7 +60,7 @@ export function useOpeningOverlay({ onSeen, onEnd }: OpeningOverlayInput) {
     );
     const skip = useCallback(() => {
         if (leaving) return;
-        onSeen();
+        onSeen?.();
         leave(SKIP_MS);
     }, [leave, leaving, onSeen]);
     // Escape.
```

Change `components/openings/OpeningOverlay.tsx`:

```diff
--- a/components/openings/OpeningOverlay.tsx
+++ b/components/openings/OpeningOverlay.tsx
@@ -17,7 +17,8 @@ type OpeningOverlayProps = {
     lang: string;
     // The theme's uploaded fonts (FeedTopView).
     fontFaces: string;
-    onSeen: () => void;
+    // Nothing to remember in the host's preview.
+    onSeen?: () => void;
     onEnd: () => void;
 };
 
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run lib/scrollContainer.test.ts hooks/useFeedOpening.test.tsx`
Expected: PASS, 7 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint lib/scrollContainer.test.ts hooks/useFeedOpening.test.tsx lib/scrollContainer.ts hooks/useFeedOpeningPreview.ts hooks/useFeedOpening.ts hooks/useOpeningOverlay.ts components/openings/OpeningOverlay.tsx`
Expected: no output from either.

- [ ] **Step 6: Commit**

```bash
git add lib/scrollContainer.test.ts hooks/useFeedOpening.test.tsx lib/scrollContainer.ts hooks/useFeedOpeningPreview.ts hooks/useFeedOpening.ts hooks/useOpeningOverlay.ts components/openings/OpeningOverlay.tsx
git commit -m "KAN-351: Preview the opening from edit mode" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 21: In the Theme sheet

A new section after Design. The admin's theme editor shares this sheet and passes no `opening`, so it doesn't show there.

**Files:**
- Test: `components/feed/edit/FeedThemeSheet.test.tsx`
- Modify: `components/feed/edit/FeedThemeSheet.tsx`
- Modify: `components/feed/edit/FeedEditThemeSheet.tsx`
- Modify: `components/feed/edit/FeedEditTop.tsx`
- Modify: `components/feed/edit/FeedEditTop.stories.tsx`

- [ ] **Step 1: Write the failing tests**

Change `components/feed/edit/FeedThemeSheet.test.tsx`:

```diff
--- a/components/feed/edit/FeedThemeSheet.test.tsx
+++ b/components/feed/edit/FeedThemeSheet.test.tsx
@@ -1,6 +1,7 @@
 import { cleanup, fireEvent, render, screen } from '@testing-library/react';
 import { afterEach, describe, expect, it, vi } from 'vitest';
 
+import type { FeedOpeningChoices } from '@/components/feed/edit/FeedOpeningPicker';
 import { FeedThemeSheet } from '@/components/feed/edit/FeedThemeSheet';
 import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
 import type { FontPairings } from '@/components/saveMyDate/editor/typography/FontPairingSetting';
@@ -33,6 +34,9 @@ const options: ThemeRadioOption[] = [
     },
 ];
 
+// The picker has its own test.
+vi.mock('@/components/feed/edit/FeedOpeningPicker', () => ({ FeedOpeningPicker: ({ value }: { value: string }) => <p>opening: {value}</p> }));
+
 function renderSheet(solidColor?: string, themes: ThemeRadioOption[] = options, disabled = false, pairings: FontPairings | null = null) {
     const props = { onSelect: vi.fn(), onSolidColor: vi.fn() };
     render(
@@ -56,6 +60,30 @@ function renderSheet(solidColor?: string, themes: ThemeRadioOption[] = options,
 }
 
 describe('FeedThemeSheet', () => {
+    it("shows how the invitation opens only where there is a choice (not in an admin's theme)", () => {
+        const sheet = (opening?: FeedOpeningChoices) => (
+            <FeedThemeSheet
+                open
+                isDesktop={false}
+                options={options}
+                fontFaces=""
+                hasInvitationThemes={false}
+                disabled={false}
+                solidDisabled={false}
+                previewTitle="Wedding"
+                solidColor={undefined}
+                opening={opening}
+                onSelect={vi.fn()}
+                onSolidColor={vi.fn()}
+                onClose={vi.fn()}
+            />
+        );
+        const { rerender } = render(sheet());
+        expect(screen.queryByText(/opening:/)).toBeNull();
+        rerender(sheet({ value: 'doors' } as FeedOpeningChoices));
+        expect(screen.getByText('opening: doors')).toBeInTheDocument();
+    });
+
     it('lists the themes under the Theme title and sends a pick', () => {
         const { onSelect } = renderSheet();
         expect(screen.getByRole('dialog', { name: 'theme' })).toBeTruthy();
```

- [ ] **Step 2: See them fail**

Run: `npx vitest run components/feed/edit/FeedThemeSheet.test.tsx`
Expected: FAIL: no `opening: doors` on screen.

- [ ] **Step 3: Write the code**

Change `components/feed/edit/FeedThemeSheet.tsx`:

```diff
--- a/components/feed/edit/FeedThemeSheet.tsx
+++ b/components/feed/edit/FeedThemeSheet.tsx
@@ -4,6 +4,7 @@ import { useTranslations } from 'next-intl';
 import { useId } from 'react';
 
 import { FeedEditSheetFrame } from '@/components/feed/edit/FeedEditSheetFrame';
+import { type FeedOpeningChoices, FeedOpeningPicker } from '@/components/feed/edit/FeedOpeningPicker';
 import { FeedSolidColors } from '@/components/feed/edit/FeedSolidColors';
 import { InvitationFontFaces } from '@/components/manage/InvitationFontFaces';
 import { ThemePresetRadioGroup, type ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
@@ -21,6 +22,8 @@ type FeedThemeSheetProps = {
     solidColor: string | undefined;
     // The host's font pairings (KAN-338), drawn under the picked design's row; null without a Save my date design.
     pairings?: FontPairings | null;
+    // How the invitation opens (KAN-347).
+    opening?: FeedOpeningChoices;
     onSelect: (choice: string | null) => void;
     onSolidColor: (color: string) => void;
     onClose: () => void;
@@ -39,6 +42,7 @@ export function FeedThemeSheet({
     previewTitle,
     solidColor,
     pairings,
+    opening,
     onSelect,
     onSolidColor,
     onClose,
@@ -75,6 +79,9 @@ export function FeedThemeSheet({
                         onSelectAction={onSelect}
                     />
                 </section>
+
+                {/* Opening */}
+                {opening && <FeedOpeningPicker {...opening} />}
             </div>
         </FeedEditSheetFrame>
     );
```

Change `components/feed/edit/FeedEditThemeSheet.tsx`:

```diff
--- a/components/feed/edit/FeedEditThemeSheet.tsx
+++ b/components/feed/edit/FeedEditThemeSheet.tsx
@@ -1,15 +1,23 @@
 'use client';
 
+import type { FeedOpeningChoices } from '@/components/feed/edit/FeedOpeningPicker';
 import { FeedThemeSheet } from '@/components/feed/edit/FeedThemeSheet';
 import type { FeedEditSession } from '@/hooks/useFeedEditSession';
 import { useFeedEditThemeGrid } from '@/hooks/useFeedEditThemeGrid';
 import { useFeedThemeTypography } from '@/hooks/useFeedThemeTypography';
 import type { EventDetailResponseDto } from '@/lib/api/types';
 
-type FeedEditThemeSheetProps = { event: EventDetailResponseDto; session: FeedEditSession; open: boolean; isDesktop: boolean; onClose: () => void };
+type FeedEditThemeSheetProps = {
+    event: EventDetailResponseDto;
+    session: FeedEditSession;
+    opening: FeedOpeningChoices;
+    open: boolean;
+    isDesktop: boolean;
+    onClose: () => void;
+};
 
 // Edit mode's Theme sheet, with the themes the event can wear. Without Save my date it isn't drawn, so no theme loads.
-export function FeedEditThemeSheet({ event, session, open, isDesktop, onClose }: FeedEditThemeSheetProps) {
+export function FeedEditThemeSheet({ event, session, opening, open, isDesktop, onClose }: FeedEditThemeSheetProps) {
     const grid = useFeedEditThemeGrid(event, session);
     const pairings = useFeedThemeTypography(event, session);
 
@@ -25,6 +33,7 @@ export function FeedEditThemeSheet({ event, session, open, isDesktop, onClose }:
             previewTitle={grid.previewTitle}
             solidColor={grid.solidColor}
             pairings={pairings}
+            opening={opening}
             onSelect={grid.select}
             onSolidColor={grid.selectSolid}
             onClose={onClose}
```

Change `components/feed/edit/FeedEditTop.tsx`:

```diff
--- a/components/feed/edit/FeedEditTop.tsx
+++ b/components/feed/edit/FeedEditTop.tsx
@@ -25,6 +25,7 @@ import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
 import { FeedTopFrame, type FeedTopParts, type FeedTopProps, PLAIN_PARTS } from '@/components/feed/layout/FeedTopFrame';
 import { LazyInvitationRsvpPicture } from '@/components/feed/rsvp/LazyInvitationRsvp';
 import { SettingsPartEditor } from '@/components/manage/settings/SettingsPartEditor';
+import { OpeningOverlay } from '@/components/openings/OpeningOverlay';
 import { EditorConflictDialog } from '@/components/saveMyDate/editor/EditorConflictDialog';
 import { EditorLeaveDialog } from '@/components/saveMyDate/editor/EditorLeaveDialog';
 import { DeleteSectionDialog } from '@/components/saveMyDate/editor/sections/DeleteSectionDialog';
@@ -47,6 +48,8 @@ import { useFeedGraduatesTop } from '@/hooks/useFeedGraduatesTop';
 import { useFeedInvitationAddItems } from '@/hooks/useFeedInvitationAddItems';
 import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
 import { useFeedModuleTiles } from '@/hooks/useFeedModuleTiles';
+import { useFeedOpening } from '@/hooks/useFeedOpening';
+import { useFeedOpeningPreview } from '@/hooks/useFeedOpeningPreview';
 import { useEditPageTheme } from '@/hooks/useFeedPageTheme';
 import { useFeedPhotoUploads } from '@/hooks/useFeedPhotoUploads';
 import { useFeedReadyTexts } from '@/hooks/useFeedReadyTexts';
@@ -155,7 +158,11 @@ export function FeedEditTop({
     const uploadImage = useMemo(() => source?.uploadImage ?? feedImageUploader(event.id), [event.id, source?.uploadImage]);
     const sheetUploads = useMemo(() => ({ uploadImage, remember: uploads.remember }), [uploadImage, uploads.remember]);
     const photoSlots = useFeedPhotoUploads({ eventId: event.id, store: session.store, remember: uploads.remember, sendPhoto: source?.sendPhoto });
-    const { previewing, toggle: togglePreview } = useFeedEditPreview();
+    const eye = useFeedEditPreview();
+    const openingPreview = useFeedOpeningPreview();
+    // The eye's preview, or the opening's: it opens onto the page as guests see it.
+    const previewing = eye.previewing || openingPreview.playing;
+    const { toggle: togglePreview } = eye;
     // Undo and redo (KAN-329): every edit until Save or Cancel. Not while previewing or saving.
     const historyOn = !previewing && !session.saving;
     const { undo: undoEdit, redo: redoEdit } = session;
@@ -178,6 +185,7 @@ export function FeedEditTop({
         wallTheme: session.wallTheme,
     });
     const { defaultLook } = view;
+    const opening = useFeedOpening({ event, title: eventText.titleText?.value ?? event.title, session, view, preview: openingPreview });
     useEditPageTheme(event.id, session.wallTheme, session.background, view.backdrop, defaultLook && defaultLookWash(defaultLook));
     // The design on the page: the default look's while there is no theme (KAN-346).
     const design = defaultLook ? view.ctx.theme : session.theme;
@@ -485,17 +493,29 @@ export function FeedEditTop({
                     onCloseAction={preview.closeEditor}
                 />
 
-                {/* Theme */}
+                {/* Theme: steps aside while its opening plays */}
                 {!themeOnly && (
                     <FeedEditThemeSheet
                         event={event}
                         session={session}
-                        open={panels.themeOpen}
+                        opening={opening.choices}
+                        open={panels.themeOpen && !openingPreview.playing}
                         isDesktop={preview.isDesktop}
                         onClose={panels.closeTheme}
                     />
                 )}
 
+                {/* The opening, as a guest sees it */}
+                {opening.shown && (
+                    <OpeningOverlay
+                        opening={opening.shown}
+                        words={opening.words}
+                        lang={view.lang}
+                        fontFaces={view.fontFaces}
+                        onEnd={openingPreview.stop}
+                    />
+                )}
+
                 {/* Add section */}
                 <FeedAddSectionSheet
                     kind="invitation"
```

Change `components/feed/edit/FeedEditTop.stories.tsx`:

```diff
--- a/components/feed/edit/FeedEditTop.stories.tsx
+++ b/components/feed/edit/FeedEditTop.stories.tsx
@@ -22,6 +22,7 @@ import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
 import { createSection } from '@/lib/invitation/newSection';
 import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
 import type { Graduate, InvitationSection } from '@/lib/invitation/sections';
+import { OPENING_SINCE } from '@/lib/openings/openings';
 import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';
 
 // Stand-ins for today's feed blocks; their own stories cover how they look.
@@ -284,3 +285,19 @@ export const InvitationModeDefaultLook: Story = {
     parameters: { app: { event: newEvent, member: storyHostMember } },
     play: waitForRsvpForm,
 };
+
+// The opening's Preview, from the Theme sheet (KAN-347): over the page as guests see it, with the sheet out of the way.
+const openingEvent = { ...newEvent, createdAt: OPENING_SINCE };
+
+export const OpeningPreview: Story = {
+    args: { event: openingEvent, sections: [SAMPLE_SECTIONS.locations as InvitationSection] },
+    parameters: { app: { event: openingEvent, member: storyHostMember } },
+    play: async ({ canvasElement, globals }) => {
+        const copy = copyFor(globals);
+        const page = within(canvasElement.ownerDocument.body);
+        await userEvent.click(await page.findByRole('button', { name: copy.FeedEditor.themes }));
+        const sheet = within(await page.findByRole('dialog', { name: copy.ManagePage.sections.theme }));
+        await userEvent.click(await sheet.findByRole('button', { name: copy.InvitationOpening.preview }));
+        await expect(await page.findByRole('button', { name: copy.InvitationOpening.open })).toBeInTheDocument();
+    },
+};
```

- [ ] **Step 4: See them pass**

Run: `npx vitest run components/feed/edit/FeedThemeSheet.test.tsx`
Expected: PASS, 8 tests.

- [ ] **Step 5: Types and lint**

Run: `npx tsc --noEmit` and `npx eslint components/feed/edit/FeedThemeSheet.test.tsx components/feed/edit/FeedThemeSheet.tsx components/feed/edit/FeedEditThemeSheet.tsx components/feed/edit/FeedEditTop.tsx components/feed/edit/FeedEditTop.stories.tsx`
Expected: no output from either.

- [ ] **Step 6: Look at it**

Run `npx storybook dev -p 6107 --ci --no-open` and open the `OpeningPreview` story of FeedEditTop at 375 and 1280 px, in Greek and English.
Expected: the sheet and the editing tools are gone while the opening shows.
Stop Storybook afterwards.

- [ ] **Step 7: Commit**

```bash
git add components/feed/edit/FeedThemeSheet.test.tsx components/feed/edit/FeedThemeSheet.tsx components/feed/edit/FeedEditThemeSheet.tsx components/feed/edit/FeedEditTop.tsx components/feed/edit/FeedEditTop.stories.tsx
git commit -m "KAN-351: The opening's choices in the Theme sheet" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

### Task 22: Check it and open the PR

- [ ] **Step 1: Run every check**

These don't depend on each other: run the first three at the same time, then the build alone, because it needs the memory.

```bash
npx tsc --noEmit
npx eslint .
npx vitest run
NODE_OPTIONS=--max-old-space-size=9000 npx next build --webpack
```

Expected: no errors, all tests pass, the build finishes. If a dev server ran, `git checkout -- AGENTS.md`.

- [ ] **Step 2: See it as a host**

Follow the `checking-signed-in-ui-locally` skill, at 375 and 1280 px:

| Check | Expected |
|---|---|
| Edit mode, Theme | "Άνοιγμα" after the designs, with the event's own opening picked |
| Pick each of the four and Preview it | Each ends on the invitation with no blank moment |
| Pick doors, undo | Back to the one before |
| Pick doors, Save, reload | Doors still picked |
| Pick another theme, Save | Doors still picked |
| Preview, scrolled down | Plays from the page's top, then the sheet is back and the page is where it was |
| Preview, then open the event as a guest on the same device | The opening still plays |
| "Χωρίς άνοιγμα", Save, as a new guest | No opening |

- [ ] **Step 3: Ask the owner, then push and open the PR into `staging`**

```bash
git push -u origin HEAD
gh pr create --base staging --title "KAN-351: Openings: the host's choices and Preview" --body-file - <<'EOF'
Hosts pick how their invitation opens in edit mode's Theme sheet: envelope, doors, bow, glass or none. Preview plays it over the page as a guest sees it. The pick is held until Save and works with undo.

Checked: tsc, eslint, vitest, build, and the table in Task 22 of the plan at 375 and 1280 px. SEO: no new route, no metadata changed.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
```

- [ ] **Step 4: Wait for the owner on the visual check**

New stories always make `visual-regression` red. Send the owner the report link. Never tick the box. Then follow the `landing-a-pr-on-staging` skill.

## At the release

- [ ] The backend release that contains KAN-348 goes to production first.
- [ ] Move `OPENING_SINCE` in `lib/openings/openings.ts` to the release day, together with `EVERY_SECTION_SINCE` and never before it.
- [ ] On a real iPhone: the envelope's flap and the doors (Safari's own 3D, which the test engine on Windows doesn't draw), and the glass.
- [ ] On a real Android phone: the glass's blur stays smooth.
- [ ] After hosts have saved a choice, an older version of the app can't read those layouts. A rollback must keep the `opening` line in `lib/invitation/document.ts`.
