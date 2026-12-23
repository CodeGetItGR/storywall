# KAN-345 Save my date theme in the creation wizard: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the creation wizard, weddings and baptisms with Save my date pick one of their Save my date themes. They can preview it as a full-screen sample invitation, and the event's feed starts on it.

**Architecture:** All frontend. The wizard's Theme step switches to Save my date cards when the plan has `save_my_date`. The pick is saved to the draft's feed layout just before checkout, through one theme-switch function shared with the Theme page. A failed save is remembered in localStorage. The feed retries it once on the host's first visit and shows a one-time notice if that fails too. The preview draws the theme on a sample event with the same read-only feed code guests see.

**Tech stack:** Next.js App Router, React 19, TanStack Query, next-intl, Tailwind 4, vitest + Testing Library, Storybook.

**Spec:** `docs/superpowers/specs/2026-12-19-kan-345-wizard-save-my-date-theme-design.md`. Every task follows it. Read it first.

**Ground rules (from `CLAUDE.md`):**
- Work only in the worktree `C:\Users\User\WebstormProjects\storywall\.claude\worktrees\kan-345-wizard-theme`, on branch `claude/kan-345-wizard-theme-step`.
- Stage files by name. Each commit message starts with `KAN-345:` and ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No copy beyond the approved table in Task 9. Every image has real, localized alt text.
- Put a JSX comment above every visual section. Keep components as render shells, with logic in hooks and `lib/`.
- Run one test file with `npx vitest run <file>`.

## File map

| File | Status | Job |
|---|---|---|
| `lib/feedThemeSwitch.ts` | new | Plans and saves a feed-layout theme switch, retrying a stale revision once. Shared by the Theme page, the wizard and the feed retry. |
| `hooks/useFeedThemeSwitch.ts` | change | Uses `lib/feedThemeSwitch`; behaviour unchanged. |
| `lib/pendingFeedTheme.ts` | new | localStorage: the theme a paid event still has to get. |
| `lib/createEventSaveMyDateTheme.ts` | new | Wizard rules: who gets Save my date themes, the picked slug, the draft's starter event. |
| `lib/createEventWizardDraft.ts` | change | Keeps `saveMyDateThemeSlug`. |
| `hooks/useWizardSaveMyDateThemes.ts` | new | The step's cards, loading state and pick. |
| `lib/draftFeedTheme.ts` | new | Saves the pick to the draft: saved, withdrawn or failed (with the error). |
| `hooks/useCreateEventFormController.ts` | change | Steps, submit order, remember on failure, withdrawn goes back to the step. |
| `providers/createEvent/CreateEventFormContext.tsx` | change | `saveMyDateThemes` on the context value. |
| `lib/wizardThemePreview.ts` | new | The preview's sample event and layout. |
| `hooks/useWizardThemePreview.ts` | new | Loads one theme's preview: loading, failed or ready. |
| `components/event/create/wizard/theme/ThemePreviewModal.tsx` | new | The full-screen preview. |
| `components/event/create/wizard/theme/ThemePreviewInvitation.tsx` | new | The read-only invitation inside it. |
| `components/manage/ThemePresetRadioGroup.tsx` | change | Optional `below` slot under each card. |
| `components/event/create/wizard/theme/ThemeStep.tsx` | change | Save my date cards with Preview buttons, or the wall presets as today. |
| `hooks/usePendingFeedTheme.ts` | new | The feed's quiet retry and the notice state. |
| `components/feed/PendingThemeNotice.tsx` | new | The one-time notice. |
| `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx` | change | Draws the notice for hosts. |
| `messages/en.json`, `messages/el.json` | change | The approved keys only. |

---

### Task 1: Shared feed theme switch

**Files:**
- Create: `lib/feedThemeSwitch.ts`
- Test: `lib/feedThemeSwitch.test.ts`
- Modify: `hooks/useFeedThemeSwitch.ts`

- [ ] **Step 1: Write the failing test**

```ts
// lib/feedThemeSwitch.test.ts
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { type FeedLayoutState, saveFeedLayoutSwitch } from '@/lib/feedThemeSwitch';
import { DRAFT_REVISION_STALE_ERROR_CODE } from '@/lib/invitation/drafts';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';

const plain: FeedLayoutState = { document: defaultFeedLayout(), revision: 0, themeSlug: null };
const stale = () => new ApiError(409, { errorCode: DRAFT_REVISION_STALE_ERROR_CODE, title: 'stale', status: 409 });

function deps(save = vi.fn().mockResolvedValue({ revision: 1 })) {
    return {
        loadTheme: vi.fn().mockResolvedValue(THEME_PUBLIC_DTO),
        save,
        freshLayout: vi.fn().mockResolvedValue({ ...plain, revision: 4 }),
        wall: wallThemeDesign(null),
        eventType: 'WEDDING',
    };
}

describe('saveFeedLayoutSwitch', () => {
    it('saves the layout on the theme with its slug and the current revision', async () => {
        const d = deps();
        await saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d);
        expect(d.save).toHaveBeenCalledWith(expect.objectContaining({ revision: 0, themeSlug: THEME_PUBLIC_DTO.slug }));
        expect(d.save.mock.calls[0][0].document.themeId).not.toBe('wall');
    });

    it('reads the layout again and retries once on a stale revision', async () => {
        const d = deps(vi.fn().mockRejectedValueOnce(stale()).mockResolvedValueOnce({ revision: 5 }));
        await saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d);
        expect(d.freshLayout).toHaveBeenCalledTimes(1);
        expect(d.save).toHaveBeenLastCalledWith(expect.objectContaining({ revision: 4 }));
    });

    it('throws when the retry is stale too', async () => {
        const d = deps(vi.fn().mockRejectedValue(stale()));
        await expect(saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d)).rejects.toBeInstanceOf(ApiError);
        expect(d.save).toHaveBeenCalledTimes(2);
    });

    it('throws any other refusal at once', async () => {
        const d = deps(vi.fn().mockRejectedValue(new ApiError(500, null)));
        await expect(saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d)).rejects.toBeInstanceOf(ApiError);
        expect(d.freshLayout).not.toHaveBeenCalled();
    });

    it('moves back to the wall theme with a null slug', async () => {
        const d = deps();
        await saveFeedLayoutSwitch({ ...plain, themeSlug: THEME_PUBLIC_DTO.slug }, null, d);
        expect(d.save).toHaveBeenCalledWith(expect.objectContaining({ themeSlug: null }));
    });
});
```

If `DRAFT_REVISION_STALE_ERROR_CODE` isn't exported from `lib/invitation/drafts.ts`, export it (it is defined there and used by `isStaleRevision`).

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run lib/feedThemeSwitch.test.ts`
Expected: FAIL, because `@/lib/feedThemeSwitch` doesn't exist.

- [ ] **Step 3: Write `lib/feedThemeSwitch.ts`**

Move the planning and the retry loop out of `hooks/useFeedThemeSwitch.ts`, unchanged in behaviour:

```ts
import type { FeedLayoutSaveRequestDto } from '@/lib/api/types';
import type { FeedLayoutView } from '@/lib/feedLayout';
import { planFeedThemeSwitch, planFeedWallSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { isStaleRevision } from '@/lib/invitation/drafts';
import type { ThemeDesign } from '@/lib/invitation/theme';
import { type InvitationThemePublicDto, readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
import { themeImageIds } from '@/lib/invitation/themeSwitch';

export type FeedLayoutState = Pick<FeedLayoutView, 'document' | 'revision' | 'themeSlug'>;

// What a switch needs from its caller: the themes' public answers, the save, a fresh read of the layout, and the
// event's wall look for a move back.
export type FeedThemeSwitchDeps = {
    loadTheme: (slug: string) => Promise<InvitationThemePublicDto>;
    save: (request: FeedLayoutSaveRequestDto) => Promise<unknown>;
    freshLayout: () => Promise<FeedLayoutState>;
    wall: ThemeDesign;
    eventType: string;
};

// The layout moved onto a Save my date theme (a slug) or back to the wall theme (null).
export async function planFeedLayoutSwitch(layout: FeedLayoutState, slug: string | null, deps: FeedThemeSwitchDeps): Promise<InvitationDocument> {
    // The old theme's images must not stay behind; a theme that no longer loads leaves none to strip.
    const oldIds = layout.themeSlug
        ? await deps.loadTheme(layout.themeSlug).then(
              (theme) => themeImageIds(theme.assetUrls),
              () => new Set<string>(),
          )
        : new Set<string>();
    if (slug === null) return planFeedWallSwitch(layout.document, deps.wall, deps.eventType, oldIds);
    const target = await deps.loadTheme(slug);
    return planFeedThemeSwitch(layout.document, { ...readThemePreview(target), imageIds: themeImageIds(target.assetUrls), feedDocument: readFeedVersion(target) }, oldIds);
}

// Plans and saves the switch. A save another tab made first is read and the switch made again on top of it, once;
// any other refusal is thrown.
export async function saveFeedLayoutSwitch(current: FeedLayoutState, slug: string | null, deps: FeedThemeSwitchDeps): Promise<void> {
    let layout = current;
    for (let attempt = 0; ; attempt++) {
        const document = await planFeedLayoutSwitch(layout, slug, deps);
        try {
            await deps.save({ revision: layout.revision, themeSlug: slug, document });
            return;
        } catch (saveError) {
            if (attempt > 0 || !isStaleRevision(saveError)) throw saveError;
            layout = await deps.freshLayout();
        }
    }
}
```

- [ ] **Step 4: Point `hooks/useFeedThemeSwitch.ts` at it**

Replace the hook's `plan` callback and its inner `for` loop. Keep `loadTheme`, `freshLayout`, the `inFlight` ref, and every state and return value exactly as they are:

```ts
const deps = useMemo<FeedThemeSwitchDeps>(
    () => ({ loadTheme, save: save.mutateAsync, freshLayout, wall: wallThemeDesign(event.theme), eventType: event.eventType }),
    [loadTheme, save.mutateAsync, freshLayout, event.theme, event.eventType],
);
// in switchTo, in place of the loop:
await saveFeedLayoutSwitch(current, slug, deps);
```

Change `type LayoutState` to the imported `FeedLayoutState`. Remove the imports that are now unused: `planFeedThemeSwitch`, `planFeedWallSwitch`, `isStaleRevision`, `readFeedVersion`, `readThemePreview`, `themeImageIds`.

- [ ] **Step 5: Run the new test and the hook's existing tests**

Run: `npx vitest run lib/feedThemeSwitch.test.ts hooks/useFeedThemeSwitch app/\(main\)/\(app\)/\(event\)/events/\[eventId\]/manage/OverviewTab.themePicker.test.tsx`
Expected: all PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/feedThemeSwitch.ts lib/feedThemeSwitch.test.ts hooks/useFeedThemeSwitch.ts lib/invitation/drafts.ts
git commit -m "KAN-345: one feed theme switch for the Theme page, the wizard and the feed

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Remembered theme (localStorage)

**Files:**
- Create: `lib/pendingFeedTheme.ts`
- Test: `lib/pendingFeedTheme.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { beforeEach, describe, expect, it } from 'vitest';

import { forgetPendingFeedTheme, PENDING_FEED_THEME_KEY, readPendingFeedTheme, rememberPendingFeedTheme } from '@/lib/pendingFeedTheme';

describe('pendingFeedTheme', () => {
    beforeEach(() => window.localStorage.clear());

    it('keeps one slug per event', () => {
        rememberPendingFeedTheme('e1', 'gamos-001');
        rememberPendingFeedTheme('e2', 'safari');
        expect(readPendingFeedTheme('e1')).toBe('gamos-001');
        expect(readPendingFeedTheme('e2')).toBe('safari');
    });

    it('forgets one event only', () => {
        rememberPendingFeedTheme('e1', 'gamos-001');
        rememberPendingFeedTheme('e2', 'safari');
        forgetPendingFeedTheme('e1');
        expect(readPendingFeedTheme('e1')).toBeNull();
        expect(readPendingFeedTheme('e2')).toBe('safari');
    });

    it('reads null from missing or broken storage', () => {
        expect(readPendingFeedTheme('e1')).toBeNull();
        window.localStorage.setItem(PENDING_FEED_THEME_KEY, '{not json');
        expect(readPendingFeedTheme('e1')).toBeNull();
        window.localStorage.setItem(PENDING_FEED_THEME_KEY, JSON.stringify({ e1: 7 }));
        expect(readPendingFeedTheme('e1')).toBeNull();
    });
});
```

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run lib/pendingFeedTheme.test.ts`
Expected: FAIL, because the module is missing.

- [ ] **Step 3: Write `lib/pendingFeedTheme.ts`**

```ts
// The Save my date theme the wizard couldn't save to a new event before checkout (KAN-345): event id to theme slug,
// in this browser. The feed tries it again on the host's first visit, then forgets it.
export const PENDING_FEED_THEME_KEY = 'storywall.pendingFeedTheme';

function readAll(): Record<string, string> {
    try {
        const raw = JSON.parse(window.localStorage.getItem(PENDING_FEED_THEME_KEY) ?? 'null') as unknown;
        if (!raw || typeof raw !== 'object') return {};
        return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''));
    } catch {
        return {};
    }
}

function writeAll(all: Record<string, string>): void {
    try {
        if (Object.keys(all).length === 0) window.localStorage.removeItem(PENDING_FEED_THEME_KEY);
        else window.localStorage.setItem(PENDING_FEED_THEME_KEY, JSON.stringify(all));
    } catch {
        // Storage blocked: nothing is retried, and the event stays on the plain look until the host picks a theme.
    }
}

export function rememberPendingFeedTheme(eventId: string, slug: string): void {
    writeAll({ ...readAll(), [eventId]: slug });
}

export function readPendingFeedTheme(eventId: string): string | null {
    return readAll()[eventId] ?? null;
}

export function forgetPendingFeedTheme(eventId: string): void {
    const all = readAll();
    if (!(eventId in all)) return;
    delete all[eventId];
    writeAll(all);
}
```

- [ ] **Step 4: Run it and check it passes**

Run: `npx vitest run lib/pendingFeedTheme.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/pendingFeedTheme.ts lib/pendingFeedTheme.test.ts
git commit -m "KAN-345: remember a theme the wizard couldn't save

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Wizard rules

**Files:**
- Create: `lib/createEventSaveMyDateTheme.ts`
- Test: `lib/createEventSaveMyDateTheme.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

import {
    isSaveMyDateThemeStepAvailable,
    pickedSaveMyDateTheme,
    planStarterEvent,
    usesSaveMyDateThemes,
} from '@/lib/createEventSaveMyDateTheme';
import { starterSectionTypes } from '@/lib/feedStarterSections';

const smdPlan = { moduleKeys: ['save_my_date', 'gallery'] };

describe('usesSaveMyDateThemes', () => {
    it('is on for the wizard, a plan with Save my date, and Save my date showing', () => {
        expect(usesSaveMyDateThemes({ isWizard: true, plan: smdPlan, showsSaveMyDate: true })).toBe(true);
    });
    it('is off for the old form, a plan without it, or Save my date hidden', () => {
        expect(usesSaveMyDateThemes({ isWizard: false, plan: smdPlan, showsSaveMyDate: true })).toBe(false);
        expect(usesSaveMyDateThemes({ isWizard: true, plan: { moduleKeys: ['theme'] }, showsSaveMyDate: true })).toBe(false);
        expect(usesSaveMyDateThemes({ isWizard: true, plan: smdPlan, showsSaveMyDate: false })).toBe(false);
        expect(usesSaveMyDateThemes({ isWizard: true, plan: null, showsSaveMyDate: true })).toBe(false);
    });
});

describe('isSaveMyDateThemeStepAvailable', () => {
    it('holds the step while the catalogue loads, then needs at least one theme', () => {
        expect(isSaveMyDateThemeStepAvailable({ uses: true, isLoading: true, count: 0 })).toBe(true);
        expect(isSaveMyDateThemeStepAvailable({ uses: true, isLoading: false, count: 2 })).toBe(true);
        expect(isSaveMyDateThemeStepAvailable({ uses: true, isLoading: false, count: 0 })).toBe(false);
        expect(isSaveMyDateThemeStepAvailable({ uses: false, isLoading: false, count: 2 })).toBe(false);
    });
});

describe('pickedSaveMyDateTheme', () => {
    const slugs = ['gamos-001', 'gamos-002'];
    it('keeps a pick that is still listed', () => expect(pickedSaveMyDateTheme('gamos-002', slugs)).toBe('gamos-002'));
    it('falls back to the first theme', () => {
        expect(pickedSaveMyDateTheme(null, slugs)).toBe('gamos-001');
        expect(pickedSaveMyDateTheme('withdrawn', slugs)).toBe('gamos-001');
    });
    it('is null with no themes', () => expect(pickedSaveMyDateTheme('gamos-001', [])).toBeNull());
});

describe('planStarterEvent', () => {
    it('gives the draft the plan modules as available, so the starter sections are those of the paid event', () => {
        const starter = planStarterEvent({ eventType: 'WEDDING', createdAt: '2026-12-19T10:00:00Z', id: 'e1' }, ['save_my_date', 'wishlist']);
        expect(starterSectionTypes(starter)).toEqual(['invitation', 'date', 'countdown', 'locations', 'gallery', 'contact']);
    });
});
```

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run lib/createEventSaveMyDateTheme.test.ts`
Expected: FAIL, because the module is missing.

- [ ] **Step 3: Write `lib/createEventSaveMyDateTheme.ts`**

```ts
import type { EventModuleResponseDto, EventResponseDto } from '@/lib/api/types';
import type { StarterEvent } from '@/lib/feedStarterSections';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

// The wizard's Theme step offers the event type's Save my date themes (KAN-345) to a plan with Save my date, while
// Save my date shows here. The old one-page form keeps the wall presets.
export function usesSaveMyDateThemes({
    isWizard,
    plan,
    showsSaveMyDate,
}: {
    isWizard: boolean;
    plan: { moduleKeys: readonly string[] } | null | undefined;
    showsSaveMyDate: boolean;
}): boolean {
    return isWizard && showsSaveMyDate && (plan?.moduleKeys.includes(SAVE_MY_DATE_MODULE_KEY) ?? false);
}

// Shown while the catalogue loads, then only with a theme to pick.
export function isSaveMyDateThemeStepAvailable({ uses, isLoading, count }: { uses: boolean; isLoading: boolean; count: number }): boolean {
    return uses && (isLoading || count > 0);
}

// The host's pick while it is listed, else the first theme in the admins' order; null with none.
export function pickedSaveMyDateTheme(picked: string | null, slugs: readonly string[]): string | null {
    return picked && slugs.includes(picked) ? picked : (slugs[0] ?? null);
}

// The draft as its feed will start once paid: an unpaid draft's modules aren't available yet, so the plan's stand in.
export function planStarterEvent(event: Pick<EventResponseDto, 'id' | 'eventType' | 'createdAt'>, moduleKeys: readonly string[]): StarterEvent {
    const modules = moduleKeys.map(
        (moduleKey): EventModuleResponseDto => ({
            id: `${event.id}-${moduleKey}`,
            eventId: event.id,
            moduleKey,
            isEnabled: true,
            configuration: null,
            createdAt: event.createdAt,
            isAvailable: true,
        }),
    );
    return { eventType: event.eventType, createdAt: event.createdAt, modules };
}
```

If `EventModuleResponseDto.moduleKey` is typed as `ModuleKey`, cast with `moduleKey as ModuleKey`, as `lib/themeFeed.ts` does. Use whatever name the existing `ModuleKey` import in `lib/eventLifecycle.ts` uses.

- [ ] **Step 4: Run it and check it passes**

Run: `npx vitest run lib/createEventSaveMyDateTheme.test.ts`
Expected: PASS. If the starter list differs because `wishlist` covers `gift`, check `LISTS.WEDDING` in `lib/feedStarterSections.ts` and match the test to it. A wedding has no `gift`.

- [ ] **Step 5: Commit**

```bash
git add lib/createEventSaveMyDateTheme.ts lib/createEventSaveMyDateTheme.test.ts
git commit -m "KAN-345: wizard rules for Save my date themes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Keep the pick in the wizard draft

**Files:**
- Modify: `lib/createEventWizardDraft.ts`
- Test: `lib/createEventWizardDraft.test.ts` (add cases)
- Modify: every place that builds a `CreateEventWizardDraft` object. Find them with `grep -rn "themePresetId," hooks providers lib --include=*.ts*`.

- [ ] **Step 1: Write the failing tests** (append to the existing describe)

```ts
it('keeps the Save my date theme pick', () => {
    writeCreateEventWizardDraft({ ...draftFixture, saveMyDateThemeSlug: 'gamos-002' });
    expect(readCreateEventWizardDraft()?.saveMyDateThemeSlug).toBe('gamos-002');
});

it('reads a draft saved before the field as no pick', () => {
    const { saveMyDateThemeSlug: _omit, ...older } = { ...draftFixture, saveMyDateThemeSlug: null };
    writeCreateEventWizardDraft(older as typeof draftFixture);
    expect(readCreateEventWizardDraft()?.saveMyDateThemeSlug).toBeNull();
});
```

Use the file's existing draft fixture name in place of `draftFixture`, and add `saveMyDateThemeSlug: null` to that fixture.

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run lib/createEventWizardDraft.test.ts`
Expected: FAIL (a type error or `undefined`).

- [ ] **Step 3: Add the field**

In `CreateEventWizardDraft`, under `themePresetId`:

```ts
    // The Save my date theme picked on the wizard's Theme step (KAN-345); null before a pick.
    saveMyDateThemeSlug: string | null;
```

In `parse`: `saveMyDateThemeSlug: textOrNull(raw.saveMyDateThemeSlug),`. The version stays 1, because an older draft simply reads null.

- [ ] **Step 4: Fix the draft builders**

Run `npx tsc --noEmit`. Each error is a `CreateEventWizardDraft` literal missing the field. In the controller, it gets the new state from Task 7. Until Task 7, pass `saveMyDateThemeSlug: null` where the controller builds the draft, and replace it in Task 7.

- [ ] **Step 5: Run the tests**

Run: `npx vitest run lib/createEventWizardDraft.test.ts hooks/useCreateEventFormController.wizard.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/createEventWizardDraft.ts lib/createEventWizardDraft.test.ts hooks/useCreateEventFormController.ts
git commit -m "KAN-345: keep the Save my date theme pick in the wizard draft

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(Add any other file `tsc` pointed at.)

---

### Task 5: The step's cards hook

**Files:**
- Create: `hooks/useWizardSaveMyDateThemes.ts`
- Test: `hooks/useWizardSaveMyDateThemes.test.tsx`

- [ ] **Step 1: Write the failing test**

Mock `@/hooks/useInvitationThemeCards` so it returns cards for the event type:

```tsx
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useWizardSaveMyDateThemes } from '@/hooks/useWizardSaveMyDateThemes';

const cards = vi.hoisted(() => ({
    current: { cards: [] as { slug: string; name: string }[], fontFaces: '', isLoading: false },
    calls: [] as unknown[][],
}));
vi.mock('@/hooks/useInvitationThemeCards', () => ({
    useInvitationThemeCards: (...args: unknown[]) => {
        cards.calls.push(args);
        return cards.current;
    },
}));

const two = [
    { slug: 'gamos-001', name: 'Γάμος 001', cardColor: null, illustrationUrl: null, titleFontFamily: null, titleColor: null },
    { slug: 'gamos-002', name: 'Γάμος 002', cardColor: null, illustrationUrl: null, titleFontFamily: null, titleColor: null },
];

describe('useWizardSaveMyDateThemes', () => {
    it('loads nothing when the wizard does not use them', () => {
        renderHook(() => useWizardSaveMyDateThemes({ uses: false, eventType: 'WEDDING', picked: null, onPick: vi.fn() }));
        expect(cards.calls.at(-1)).toEqual(['WEDDING', { enabled: false }]);
    });

    it('picks the first theme until the host picks one', () => {
        cards.current = { cards: two, fontFaces: '', isLoading: false };
        const { result } = renderHook(() => useWizardSaveMyDateThemes({ uses: true, eventType: 'WEDDING', picked: null, onPick: vi.fn() }));
        expect(result.current.pickedSlug).toBe('gamos-001');
        expect(result.current.available).toBe(true);
        expect(result.current.options.map((option) => option.selected)).toEqual([true, false]);
    });

    it('passes a pick on as the slug', () => {
        cards.current = { cards: two, fontFaces: '', isLoading: false };
        const onPick = vi.fn();
        const { result } = renderHook(() => useWizardSaveMyDateThemes({ uses: true, eventType: 'WEDDING', picked: null, onPick }));
        act(() => result.current.select('invitation:gamos-002'));
        expect(onPick).toHaveBeenCalledWith('gamos-002');
    });

    it('is not available once loaded with no themes', () => {
        cards.current = { cards: [], fontFaces: '', isLoading: false };
        const { result } = renderHook(() => useWizardSaveMyDateThemes({ uses: true, eventType: 'BIRTHDAY', picked: null, onPick: vi.fn() }));
        expect(result.current.available).toBe(false);
        expect(result.current.pickedSlug).toBeNull();
    });
});
```

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run hooks/useWizardSaveMyDateThemes.test.tsx`
Expected: FAIL, because the module is missing.

- [ ] **Step 3: Write the hook**

```ts
'use client';

import { useCallback, useMemo } from 'react';

import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { useInvitationThemeCards } from '@/hooks/useInvitationThemeCards';
import { isSaveMyDateThemeStepAvailable, pickedSaveMyDateTheme } from '@/lib/createEventSaveMyDateTheme';
import { invitationThemeChoice, readThemeChoice } from '@/lib/feedThemes';

// The wizard's Save my date theme cards (KAN-345), drawn as the Theme page draws them, one always picked.
export function useWizardSaveMyDateThemes({
    uses,
    eventType,
    picked,
    onPick,
}: {
    uses: boolean;
    eventType: string;
    picked: string | null;
    onPick: (slug: string) => void;
}) {
    const themeCards = useInvitationThemeCards(eventType, { enabled: uses });
    const slugs = useMemo(() => themeCards.cards.map((card) => card.slug), [themeCards.cards]);
    const pickedSlug = uses ? pickedSaveMyDateTheme(picked, slugs) : null;
    const available = isSaveMyDateThemeStepAvailable({ uses, isLoading: themeCards.isLoading, count: slugs.length });

    const options = useMemo<ThemeRadioOption[]>(
        () =>
            themeCards.cards.map((card) => ({
                id: invitationThemeChoice(card.slug),
                presetId: invitationThemeChoice(card.slug),
                label: card.name,
                backgroundColor: card.cardColor,
                illustrationUrl: card.illustrationUrl,
                titleColor: card.titleColor,
                headingFont: null,
                titleFontFamily: card.titleFontFamily,
                neutralSwatch: true,
                selected: card.slug === pickedSlug,
            })),
        [themeCards.cards, pickedSlug],
    );

    const select = useCallback(
        (choice: string | null) => {
            const slug = readThemeChoice(choice);
            if (slug) onPick(slug);
        },
        [onPick],
    );

    const nameOf = useCallback((slug: string) => themeCards.cards.find((card) => card.slug === slug)?.name ?? slug, [themeCards.cards]);

    return { available, isLoading: uses && themeCards.isLoading, options, pickedSlug, select, nameOf, fontFaces: themeCards.fontFaces };
}

export type WizardSaveMyDateThemes = ReturnType<typeof useWizardSaveMyDateThemes>;
```

- [ ] **Step 4: Run it and check it passes**

Run: `npx vitest run hooks/useWizardSaveMyDateThemes.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add hooks/useWizardSaveMyDateThemes.ts hooks/useWizardSaveMyDateThemes.test.tsx
git commit -m "KAN-345: the wizard's Save my date theme cards

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Save the pick to the draft

**Files:**
- Create: `lib/draftFeedTheme.ts`
- Test: `lib/draftFeedTheme.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { saveDraftFeedTheme } from '@/lib/draftFeedTheme';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';

const event = { id: 'e1', eventType: 'WEDDING' as const, createdAt: '2026-12-19T10:00:00Z' };
const moduleKeys = ['save_my_date'];
const notSelectable = () => new ApiError(409, { errorCode: 'THEME_PRESET_NOT_SELECTABLE', title: 'x', status: 409 });

function io(overrides: Partial<Parameters<typeof saveDraftFeedTheme>[0]['io']> = {}) {
    return {
        fetchLayout: vi.fn().mockResolvedValue(null),
        loadTheme: vi.fn().mockResolvedValue(THEME_PUBLIC_DTO),
        save: vi.fn().mockResolvedValue({ revision: 1 }),
        sectionCopy: (type: string) => type,
        ...overrides,
    };
}

describe('saveDraftFeedTheme', () => {
    it('saves the starter layout on the theme when the draft has none', async () => {
        const deps = io();
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toEqual({ status: 'saved' });
        const request = deps.save.mock.calls[0][0];
        expect(request).toMatchObject({ revision: 0, themeSlug: THEME_PUBLIC_DTO.slug });
        expect(request.document.sections.some((section: { type: string }) => section.type === 'locations')).toBe(true);
    });

    it('does nothing when the draft is already on the theme', async () => {
        const deps = io({ fetchLayout: vi.fn().mockResolvedValue({ revision: 3, themeSlug: THEME_PUBLIC_DTO.slug, document: {}, design: {}, imageUrls: {} }) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toEqual({ status: 'saved' });
        expect(deps.save).not.toHaveBeenCalled();
    });

    it('says withdrawn when the theme is gone or refused', async () => {
        const gone = io({ loadTheme: vi.fn().mockRejectedValue(new ApiError(404, null)) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: 'gone', io: gone })).resolves.toMatchObject({ status: 'withdrawn' });
        const refused = io({ save: vi.fn().mockRejectedValue(notSelectable()) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: refused })).resolves.toMatchObject({ status: 'withdrawn' });
    });

    it('says failed on anything else', async () => {
        const deps = io({ save: vi.fn().mockRejectedValue(new ApiError(503, null)) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toMatchObject({ status: 'failed' });
    });
});
```

`fetchLayout` returning `{ themeSlug }` with an unreadable design takes `readFeedLayout`'s wall fallback. That's why the "already on the theme" check compares the DTO's `themeSlug` directly (Step 3), not the read view's.

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run lib/draftFeedTheme.test.ts`
Expected: FAIL, because the module is missing.

- [ ] **Step 3: Write `lib/draftFeedTheme.ts`**

```ts
import { ApiError } from '@/lib/api/client';
import type { EventResponseDto, FeedLayoutDto, FeedLayoutSaveRequestDto } from '@/lib/api/types';
import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import { ERROR_CODES, getErrorCode } from '@/lib/errors';
import { readFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { starterSections } from '@/lib/feedStarterSections';
import { saveFeedLayoutSwitch } from '@/lib/feedThemeSwitch';
import type { SectionCopy } from '@/lib/invitation/newSection';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';

// error: what was refused, for the wizard's existing error message.
export type DraftFeedThemeResult = { status: 'saved' } | { status: 'withdrawn' | 'failed'; error: unknown };

type DraftFeedThemeIo = {
    fetchLayout: (eventId: string) => Promise<FeedLayoutDto | null>;
    loadTheme: (slug: string) => Promise<InvitationThemePublicDto>;
    save: (request: FeedLayoutSaveRequestDto) => Promise<unknown>;
    sectionCopy: SectionCopy;
};

// The wizard's Save my date theme on the new draft's feed (KAN-345), before checkout: the layout the paid event
// starts with, moved onto the theme. Never throws: withdrawn when the theme is gone or refused, failed otherwise, each with the error.
export async function saveDraftFeedTheme({
    event,
    moduleKeys,
    slug,
    io,
}: {
    event: Pick<EventResponseDto, 'id' | 'eventType' | 'createdAt'>;
    moduleKeys: readonly string[];
    slug: string;
    io: DraftFeedThemeIo;
}): Promise<DraftFeedThemeResult> {
    try {
        const dto = await io.fetchLayout(event.id);
        if (dto?.themeSlug === slug) return { status: 'saved' };
        const start = { sections: starterSections(planStarterEvent(event, moduleKeys), io.sectionCopy) };
        const read = async () => readFeedLayout(await io.fetchLayout(event.id), null, start);
        const current = readFeedLayout(dto, null, start);
        await saveFeedLayoutSwitch(current, slug, { loadTheme: io.loadTheme, save: io.save, freshLayout: read, wall: wallThemeDesign(null), eventType: event.eventType });
        return { status: 'saved' };
    } catch (error) {
        const gone = error instanceof ApiError && error.status === 404;
        return { status: gone || getErrorCode(error) === ERROR_CODES.THEME_PRESET_NOT_SELECTABLE ? 'withdrawn' : 'failed', error };
    }
}
```

Check the real import paths of `ERROR_CODES` and `getErrorCode`: the controller already imports both, so copy its import lines. Check the `SectionCopy` type in `lib/invitation/newSection.ts`. If it isn't a function type, build the test's `sectionCopy` the way `hooks/useSectionCopy` returns it. A 404 on the layout read itself is already turned into `null` by `fetchFeedLayout`, so a 404 that reaches the catch can only come from the theme load.

- [ ] **Step 4: Run it and check it passes**

Run: `npx vitest run lib/draftFeedTheme.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/draftFeedTheme.ts lib/draftFeedTheme.test.ts
git commit -m "KAN-345: save the wizard's theme to the new draft's feed

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Wire the controller

**Files:**
- Modify: `hooks/useCreateEventFormController.ts`
- Modify: `providers/createEvent/CreateEventFormContext.tsx`
- Test: `hooks/useCreateEventFormController.wizard.test.tsx` (add cases)

- [ ] **Step 1: Write the failing tests**

In the wizard test file, mock the new pieces:

```ts
const smd = vi.hoisted(() => ({ result: { status: 'saved' } as { status: string; error?: unknown }, calls: [] as unknown[] }));
vi.mock('@/lib/saveMyDateRelease', async (original) => ({ ...(await original<object>()), showsSaveMyDate: () => true }));
vi.mock('@/lib/draftFeedTheme', () => ({
    saveDraftFeedTheme: vi.fn(async (args: unknown) => {
        smd.calls.push(args);
        return smd.result;
    }),
}));
vi.mock('@/hooks/useInvitationThemeCards', () => ({
    useInvitationThemeCards: (_type: string, { enabled }: { enabled: boolean }) => ({
        cards: enabled ? [{ slug: 'gamos-001', name: 'Γάμος 001', cardColor: null, illustrationUrl: null, titleFontFamily: null, titleColor: null }] : [],
        fontFaces: '',
        isLoading: false,
    }),
    fetchInvitationTheme: vi.fn(),
}));
const pending = vi.hoisted(() => ({ remembered: [] as [string, string][] }));
vi.mock('@/lib/pendingFeedTheme', () => ({ rememberPendingFeedTheme: (id: string, slug: string) => pending.remembered.push([id, slug]) }));
```

Then add cases. Follow how the file already drives a submit to checkout: reuse its helpers for the plan data (`plansEnabled.data`), the create mock and the checkout mock.
1. A wedding plan with `moduleKeys: ['save_my_date']` shows the `theme` step, and `saveMyDateThemes.pickedSlug` is `'gamos-001'`.
2. Submitting creates the draft, calls `saveDraftFeedTheme` with `slug: 'gamos-001'` before the checkout POST (assert the call order with the checkout mock), and sends no `themePresetId`.
3. With `smd.result = { status: 'failed', error: new Error() }`, checkout still runs and `pending.remembered` equals `[[<draft id>, 'gamos-001']]`.
4. With `smd.result = { status: 'withdrawn', error: <an ApiError 409 THEME_PRESET_NOT_SELECTABLE> }`, checkout does not run, the step goes to `theme` (`router.replace` with `step=theme`, as the file already asserts for other steps), and `error` is set.
5. A plan without `save_my_date` keeps today's behaviour: `saveDraftFeedTheme` is never called.

- [ ] **Step 2: Run them and check they fail**

Run: `npx vitest run hooks/useCreateEventFormController.wizard.test.tsx`
Expected: the new cases FAIL.

- [ ] **Step 3: Add state and the cards hook to the controller**

Next to `themePresetId`:

```ts
const [saveMyDateThemeSlug, setSaveMyDateThemeSlug] = useState<string | null>(() => saved?.saveMyDateThemeSlug ?? null);
```

After `selectedPlan` is known:

```ts
const usesSmdThemes = usesSaveMyDateThemes({ isWizard, plan: selectedPlan, showsSaveMyDate: showsSaveMyDate() });
const saveMyDateThemes = useWizardSaveMyDateThemes({ uses: usesSmdThemes, eventType: selectedEventType, picked: saveMyDateThemeSlug, onPick: setSaveMyDateThemeSlug });
```

Change the existing theme lines so a Save my date plan replaces the wall presets:

```ts
const planHasTheme = !usesSmdThemes && (selectedPlan?.moduleKeys.includes('theme') ?? false);
// ...existing themePresetsQuery / themePresets / selectedThemePresetId lines unchanged...
const themeStepAvailable = usesSmdThemes
    ? saveMyDateThemes.available
    : isThemeStepAvailable({ planHasTheme, isLoading: themePresetsQuery.isLoading, presets: themePresets });
```

Because `planHasTheme` is false for a Save my date plan, `selectedThemePresetId` is null and no wall preset goes out with the create request.

Replace the Task 4 placeholder with `saveMyDateThemeSlug` where the draft object is built, and add it to that memo's dependency list.

- [ ] **Step 4: Save the pick before the gift step**

Right after the block "A theme picked or cleared after the draft was created is saved to it too." and before the gift `try`:

```ts
// The Save my date theme goes on the draft's feed (KAN-345). A withdrawn theme sends the host back to pick again;
// any other failure never blocks payment: the feed tries again after checkout.
const smdSlug = saveMyDateThemes.pickedSlug;
if (usesSmdThemes && smdSlug && createdEvent) {
    setIsCheckoutPending(true);
    const result = await saveDraftFeedTheme({
        event: createdEvent,
        moduleKeys: selectedPlan?.moduleKeys ?? [],
        slug: smdSlug,
        io: { fetchLayout: fetchFeedLayout, loadTheme: loadInvitationTheme, save: (request) => api.put(endpoints.events.feedLayout(eventId), request), sectionCopy },
    });
    if (result.status === 'withdrawn') {
        setIsCheckoutPending(false);
        setSaveMyDateThemeSlug(null);
        void queryClient.invalidateQueries({ queryKey: invitationThemeKeys.catalogue() });
        // The same message a withdrawn wall preset shows today: no new wording.
        setError(toErrorMessage(result.error));
        goToStep('theme');
        return;
    }
    if (result.status === 'failed') rememberPendingFeedTheme(eventId, smdSlug);
}
```

This needs:
- `createdEvent`: keep the create response. Add `const [createdEvent, setCreatedEvent] = useState<EventResponseDto | null>(null)`, set it with `setCreatedDraftEventId(event.id)`, and use `let createdEventForRun = existingDraft ? createdEvent : null;` plus the fresh `event` inside the create branch. Pass whichever is set.
- `sectionCopy = useSectionCopy()` (the hook `useFeedStart` uses).
- `loadInvitationTheme = useCallback((slug) => queryClient.fetchQuery({ queryKey: invitationThemeKeys.publicTheme(slug), queryFn: () => fetchInvitationTheme(slug) }), [queryClient])`.
- `queryClient = useQueryClient()`.
- Add every new value to the `handleSubmit` dependency array.

- [ ] **Step 5: Expose it on the context**

In `CreateEventFormContext.tsx`, add to the value type: `saveMyDateThemes: WizardSaveMyDateThemes & { uses: boolean };`. In the controller's return: `saveMyDateThemes: { ...saveMyDateThemes, uses: usesSmdThemes },`. Every test or story that builds a full context value by hand needs the field too: `tsc` lists them. Give them `{ uses: false, available: false, isLoading: false, options: [], pickedSlug: null, select: () => {}, nameOf: (s: string) => s, fontFaces: '' }`.

- [ ] **Step 6: Run the tests**

Run: `npx vitest run hooks/useCreateEventFormController.wizard.test.tsx hooks/useCreateEventFormController.test.tsx hooks/useCreateEventFormController.attribution.test.tsx`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add hooks/useCreateEventFormController.ts hooks/useCreateEventFormController.wizard.test.tsx providers/createEvent/CreateEventFormContext.tsx
git commit -m "KAN-345: the wizard saves its Save my date theme before checkout

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(Add the stories and tests `tsc` asked you to update.)

---

### Task 8: The preview's sample event and layout

**Files:**
- Create: `lib/wizardThemePreview.ts`
- Test: `lib/wizardThemePreview.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';

import { eventPlaces } from '@/lib/invitation/eventPlaces';
import { invitationEventDataFromDetail } from '@/lib/invitation/eventData';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { WIZARD_PREVIEW_EVENT_ID, wizardPreviewEvent, wizardPreviewLayout } from '@/lib/wizardThemePreview';

const labels = { ceremony: 'Ceremony', reception: 'Reception' };

describe('wizardPreviewEvent', () => {
    it("uses the host's title, start and place", () => {
        const event = wizardPreviewEvent({
            eventType: 'WEDDING',
            title: 'Μαρία & Γιάννης',
            startAt: '2027-06-05T18:00',
            timezone: 'Europe/Athens',
            locationName: 'Άγιος Δημήτριος',
            locationAddress: 'Θεσσαλονίκη',
            labels,
            themeDocument: null,
        });
        expect(event.id).toBe(WIZARD_PREVIEW_EVENT_ID);
        expect(event.title).toBe('Μαρία & Γιάννης');
        expect(event.location.name).toBe('Άγιος Δημήτριος');
        expect(event.sessions?.map((session) => session.title)).toEqual(['Ceremony', 'Reception']);
    });

    it('fills in the samples where nothing was typed', () => {
        const event = wizardPreviewEvent({ eventType: 'WEDDING', title: '', startAt: '', timezone: '', locationName: '', locationAddress: '', labels, themeDocument: null });
        const { partnerAName, partnerBName } = SAMPLE_SECTIONS.coupleNames.data;
        expect(event.title).toBe(`${partnerAName} & ${partnerBName}`);
        expect(event.location.name).toBe(SAMPLE_SECTIONS.locations.data.ceremony);
        expect(event.schedule.startAt).toBeTruthy();
    });

    it('gives Places a ceremony and a reception with their pictures', () => {
        const event = wizardPreviewEvent({ eventType: 'WEDDING', title: '', startAt: '', timezone: '', locationName: '', locationAddress: '', labels, themeDocument: null });
        expect(eventPlaces(invitationEventDataFromDetail(event)).map((place) => place.art)).toEqual(['ceremony', 'reception']);
    });
});

describe('wizardPreviewLayout', () => {
    it('puts the theme on the layout, with its slug', () => {
        const layout = wizardPreviewLayout(THEME_PUBLIC_DTO);
        expect(layout.themeSlug).toBe(THEME_PUBLIC_DTO.slug);
        expect(layout.document.themeId).not.toBe('wall');
    });
});
```

Check that `invitationEventDataFromDetail` is exported from the module `lib/feedEventDetails.ts` imports it from, and fix the import. Check that `EventPlace` has an `art` field (it was added in #513).

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run lib/wizardThemePreview.test.ts`
Expected: FAIL, because the module is missing.

- [ ] **Step 3: Write `lib/wizardThemePreview.ts`**

Reuse `themeFeedEvent` and `themeFeedTitle` from `lib/themeFeed.ts`. Export `SAMPLE_TIME` and `SAMPLE_TIME_ZONE` from there if needed; do not copy them.

```ts
import type { EventDetailResponseDto, EventSessionDto, EventTypeConvention } from '@/lib/api/types';
import { defaultFeedLayout, type FeedLayoutView } from '@/lib/feedLayout';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import { feedStarterTypesFor } from '@/lib/feedStarterSections'; // see note
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { type InvitationThemePublicDto, readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';
import { themeImageIds } from '@/lib/invitation/themeSwitch';
import { THEME_FEED_SAMPLE_TIME, THEME_FEED_SAMPLE_TIME_ZONE, themeFeedEvent, themeFeedTitle } from '@/lib/themeFeed';

// The wizard's theme preview (KAN-345): never stored, never sent; its id names no event, so nothing is fetched for it.
export const WIZARD_PREVIEW_EVENT_ID = 'wizard-theme-preview';
const RECEPTION_AFTER_MS = 3 * 60 * 60 * 1000;

export type WizardPreviewInput = {
    eventType: string;
    title: string;
    // The wizard's datetime-local value and time zone; empty when not typed.
    startAt: string;
    timezone: string;
    locationName: string;
    locationAddress: string;
    // The wizard's first-session title and the existing Reception label, in the host's language.
    labels: { ceremony: string; reception: string };
    // The theme's own invitation, for its names when the host typed no title; null to use the samples'.
    themeDocument: InvitationDocument | null;
};

function session(id: string, title: string, startAt: string, name: string, address: string, isMain: boolean): EventSessionDto {
    // Fill every other required EventSessionDto field with its empty value; copy the shape from an existing
    // fixture (grep "isMain:" lib/__fixtures__ components/**/*.stories.tsx).
    return { id, title, startAt, endAt: null, locationName: name, locationAddress: address, mapsUrl: null, isMain } as EventSessionDto;
}

// The sample event the preview draws: the host's title, start and place where typed, the samples' otherwise, and a
// ceremony and a reception so Places shows both of the theme's place pictures.
export function wizardPreviewEvent(input: WizardPreviewInput): EventDetailResponseDto {
    const title = input.title.trim() || themeFeedTitle(input.eventType, input.themeDocument ?? { sections: [] } as unknown as InvitationDocument);
    const base = themeFeedEvent(input.eventType, title);
    const start = input.startAt ? new Date(input.startAt).toISOString() : THEME_FEED_SAMPLE_TIME;
    const timezone = input.timezone || THEME_FEED_SAMPLE_TIME_ZONE;
    const placeName = input.locationName.trim() || SAMPLE_SECTIONS.locations.data.ceremony;
    const placeAddress = input.locationAddress.trim() || SAMPLE_SECTIONS.locations.data.ceremonyAddress;
    const { reception, receptionAddress } = SAMPLE_SECTIONS.locations.data;
    const receptionStart = new Date(Date.parse(start) + RECEPTION_AFTER_MS).toISOString();
    return {
        ...base,
        id: WIZARD_PREVIEW_EVENT_ID,
        eventType: input.eventType as EventTypeConvention,
        schedule: { ...base.schedule, startAt: start, timezone },
        location: { name: placeName, address: placeAddress, mapsUrl: null },
        sessions: [
            session(`${WIZARD_PREVIEW_EVENT_ID}-ceremony`, input.labels.ceremony, start, placeName, placeAddress, true),
            session(`${WIZARD_PREVIEW_EVENT_ID}-reception`, input.labels.reception, receptionStart, reception, receptionAddress, false),
        ],
        modules: base.modules.map((module) => ({ ...module, id: `${WIZARD_PREVIEW_EVENT_ID}-${module.moduleKey}`, eventId: WIZARD_PREVIEW_EVENT_ID })),
    };
}

// The theme as a new event's feed starts on it: its feed version, or what a theme switch builds on the starter layout.
export function wizardPreviewLayout(dto: InvitationThemePublicDto, start: InvitationDocument = defaultFeedLayout()): FeedLayoutView {
    const preview = readThemePreview(dto);
    const document = planFeedThemeSwitch(start, { ...preview, imageIds: themeImageIds(dto.assetUrls), feedDocument: readFeedVersion(dto) }, new Set());
    return { document, theme: preview.theme, media: preview.media, pageTone: preview.pageTone, revision: 0, themeSlug: dto.slug };
}
```

Notes for the implementer:
- Rename and export `SAMPLE_TIME` and `SAMPLE_TIME_ZONE` in `lib/themeFeed.ts` as `THEME_FEED_SAMPLE_TIME` and `THEME_FEED_SAMPLE_TIME_ZONE`, and update their uses there.
- Drop the `feedStarterTypesFor` import. The caller (Task 10) passes `defaultFeedLayout({ sections: starterSections(starterEvent, sectionCopy) })` as `start`, so the preview shows the same sections the paid event will.
- `themeFeedTitle` takes the theme's document. Pass `readThemePreview(dto).document` from the hook, and keep `themeDocument` typed as `InvitationDocument | null`. Replace the `{ sections: [] }` cast with a tiny guard: `input.themeDocument ? themeFeedTitle(type, input.themeDocument) : samplesTitle(type)`, where `samplesTitle` is extracted from `themeFeedTitle`'s fallback branch and exported from `lib/themeFeed.ts`.
- `EventSessionDto`: use the real type name from `lib/api/types.ts` (the one `EventDetailResponseDto.sessions` holds) and fill every field it requires. No `as` cast.

- [ ] **Step 4: Run it and check it passes**

Run: `npx vitest run lib/wizardThemePreview.test.ts lib/themeFeed.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/wizardThemePreview.ts lib/wizardThemePreview.test.ts lib/themeFeed.ts
git commit -m "KAN-345: the theme preview's sample event and layout

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Copy (approved 2026-12-19)

**Files:** `messages/en.json`, `messages/el.json`

Add exactly these keys. Nothing else changes.

| Key | EN | EL |
|---|---|---|
| `CreateEventPage.wizard.theme.previewLabel` | `Preview {name}` | `Προεπισκόπηση {name}` |
| `CreateEventPage.wizard.theme.pick` | `Pick theme` | `Επιλογή θέματος` |
| `CreateEventPage.wizard.theme.previewFailed` | `This theme can't be shown.` | `Αυτό το θέμα δεν μπορεί να εμφανιστεί.` |
| `FeedPage.themeNotApplied.text` | `The theme wasn't applied.` | `Το θέμα δεν εφαρμόστηκε.` |
| `FeedPage.themeNotApplied.pick` | `Pick theme` | `Επιλογή θέματος` |

These existing keys are reused as they are: `CreateEventPage.wizard.details.preview` (Preview), `CreateEventPage.wizard.close` (Close), `FeedPage.close` (Close), `CreateEventPage.initialSessions.<TYPE>.title` (Ceremony) and `SectionStart.hints.program.reception` (Reception).

A withdrawn theme (Task 7) shows the existing API error message through `toErrorMessage`, as a withdrawn wall preset does today. **Stop and ask the user before writing any other string.**

- [ ] **Step 1:** Add the keys to both files in the same position, keeping the files' key order.
- [ ] **Step 2:** Run `npx vitest run messages` (the locale parity test, if there is one: `grep -rln "en.json" lib/*.test.ts messages 2>/dev/null`), then `npx tsc --noEmit`.
- [ ] **Step 3: Commit**

```bash
git add messages/en.json messages/el.json
git commit -m "KAN-345: copy for the theme preview and the theme notice

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: The preview modal

**Files:**
- Create: `hooks/useWizardThemePreview.ts`
- Create: `components/event/create/wizard/theme/ThemePreviewInvitation.tsx`
- Create: `components/event/create/wizard/theme/ThemePreviewModal.tsx`
- Test: `components/event/create/wizard/theme/ThemePreviewModal.test.tsx`
- Modify (only if needed): `components/admin/saveMyDate/themes/ThemeFeedSurface.tsx`, to take an optional `eventId` prop (default `THEME_FEED_EVENT_ID`)

- [ ] **Step 1: Write the hook**

```ts
'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { useInvitationFonts } from '@/hooks/useAdminInvitationThemes';
import { fetchInvitationTheme } from '@/hooks/useInvitationThemeCards';
import { useSectionCopy } from '@/hooks/useSectionCopy';
import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import { getInitialSessionTitleKey } from '@/lib/createEventCatalog';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { starterSections } from '@/lib/feedStarterSections';
import { invitationThemeKeys } from '@/lib/invitation/themeCatalogue';
import { readThemePreview } from '@/lib/invitation/themePreview';
import { WIZARD_PREVIEW_EVENT_ID, wizardPreviewEvent, wizardPreviewLayout } from '@/lib/wizardThemePreview';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

// One Save my date theme on the wizard's sample event (KAN-345); slug null: closed.
export function useWizardThemePreview(slug: string | null) {
    const t = useTranslations('CreateEventPage');
    const tHints = useTranslations('SectionStart.hints.program');
    const sectionCopy = useSectionCopy();
    const { title, startAt, timezone, locationName, locationAddress, selectedEventType, selectedPlan } = useCreateEventForm();
    const query = useQuery({ queryKey: invitationThemeKeys.publicTheme(slug ?? ''), queryFn: () => fetchInvitationTheme(slug!), enabled: slug !== null });
    const fonts = useInvitationFonts(slug !== null);

    const state = useMemo(() => {
        if (slug === null) return { status: 'closed' as const };
        if (query.error) return { status: 'failed' as const };
        if (!query.data) return { status: 'loading' as const };
        try {
            const starter = planStarterEvent({ id: WIZARD_PREVIEW_EVENT_ID, eventType: selectedEventType, createdAt: new Date().toISOString() }, selectedPlan?.moduleKeys ?? []);
            const start = defaultFeedLayout({ sections: starterSections(starter, sectionCopy) });
            const event = wizardPreviewEvent({
                eventType: selectedEventType,
                title,
                startAt,
                timezone,
                locationName,
                locationAddress,
                labels: { ceremony: t(getInitialSessionTitleKey(selectedEventType)), reception: tHints('reception') },
                themeDocument: readThemePreview(query.data).document,
            });
            return { status: 'ready' as const, event, layout: wizardPreviewLayout(query.data, start) };
        } catch {
            return { status: 'failed' as const };
        }
    }, [slug, query.data, query.error, selectedEventType, selectedPlan, sectionCopy, title, startAt, timezone, locationName, locationAddress, t, tHints]);

    return { state, uploadedFonts: fonts.data ?? [] };
}
```

Check that `selectedPlan`, `startAt`, `timezone`, `locationName` and `locationAddress` are on the context value, and add any that are missing to the controller's return. `getInitialSessionTitleKey` returns a path under `CreateEventPage`, so the translator must be `CreateEventPage`.

- [ ] **Step 2: Write `ThemePreviewInvitation.tsx`**

It draws the layout read-only, as a guest sees it. Base it on how `ThemeFeedEditor` (`components/admin/saveMyDate/themes/ThemeFeedEditor.tsx`) draws its guest cover, and on `FeedLookTop`:

```tsx
'use client';

import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { useFeedPageTheme } from '@/hooks/useFeedPageTheme';
import { useFeedTop } from '@/hooks/useFeedTop';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedLayoutView } from '@/lib/feedLayout';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

type Props = { event: EventDetailResponseDto; layout: FeedLayoutView };

// The theme's invitation on the sample event, as a guest sees it: no host tools, nothing editable (KAN-345).
export function ThemePreviewInvitation(props: Props) {
    return (
        <SignedOutEventProvider>
            <FeedEditorFlagProvider enabled>
                <PreviewBody {...props} />
            </FeedEditorFlagProvider>
        </SignedOutEventProvider>
    );
}

function PreviewBody({ event, layout }: Props) {
    const view = useFeedTop(event, { document: layout.document, theme: layout.theme, media: layout.media, pageTone: layout.pageTone, asGuest: true });
    const shown = useFeedPageTheme(event, view.pageBackground, view.backdrop);
    return (
        <ThemeFeedSurface eventId={event.id}>
            {/* Invitation */}
            <div className="mx-auto flex w-full flex-col pb-16 lg:max-w-2xl">
                <FeedLookTop
                    view={view}
                    mode="invitation"
                    cover={(topArt) => <FeedCoverBlock event={shown} topArt={topArt} isHost={false} wishlist={false} editing={false} />}
                    stories={null}
                    rsvp={null}
                />
            </div>
        </ThemeFeedSurface>
    );
}
```

Match `FeedCoverBlock`'s required props to its real signature (graduates, `graduatesCtx`): copy the guest branch of `ThemeFeedEditor`'s `cover(false)`. If `ThemeFeedSurface` has no `eventId` prop, add one: `({ children, eventId = THEME_FEED_EVENT_ID })`, and pass it to `useFeedPageThemeOverride(eventId)`. That change is invisible to the admin page.

- [ ] **Step 3: Write `ThemePreviewModal.tsx`**

```tsx
'use client';

import { useTranslations } from 'next-intl';

import { ThemePreviewInvitation } from '@/components/event/create/wizard/theme/ThemePreviewInvitation';
import { InvitationFontFaces } from '@/components/manage/InvitationFontFaces';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/LoadingState';
import { Modal } from '@/components/ui/modal';
import { useWizardThemePreview } from '@/hooks/useWizardThemePreview';

type Props = { slug: string | null; name: string; fontFaces: string; onPick: (slug: string) => void; onClose: () => void };

// A Save my date theme full screen on the wizard's sample event, with Pick theme at the bottom (KAN-345).
export function ThemePreviewModal({ slug, name, fontFaces, onPick, onClose }: Props) {
    const t = useTranslations('CreateEventPage.wizard');
    const { state } = useWizardThemePreview(slug);

    return (
        <Modal open={slug !== null} onClose={onClose} size="full" closeLabel={t('close')} ariaLabel={name}>
            {/* Header */}
            <Modal.Header>
                <h2 className="pr-10 text-[15px] font-semibold text-ink">{name}</h2>
            </Modal.Header>

            {/* Invitation */}
            <Modal.Body className="bg-white p-0">
                <InvitationFontFaces css={fontFaces} />
                {state.status === 'loading' && <LoadingState size="md" className="h-full" />}
                {state.status === 'failed' && (
                    <p role="alert" className="flex h-full items-center justify-center p-6 text-sm text-status-danger">
                        {t('theme.previewFailed')}
                    </p>
                )}
                {state.status === 'ready' && <ThemePreviewInvitation event={state.event} layout={state.layout} />}
            </Modal.Body>

            {/* Footer */}
            <Modal.Footer>
                <Button className="w-full" onClick={() => slug && onPick(slug)}>
                    {t('theme.pick')}
                </Button>
            </Modal.Footer>
        </Modal>
    );
}
```

Use the real `Modal` subcomponents and `Button` path. `components/ui/modal.tsx` lists them; if there is no `Header` or `Footer`, lay the three sections out in `Modal.Body` as a flex column, with the invitation scrolling (`min-h-0 flex-1 overflow-y-auto`) and the button pinned below it.

- [ ] **Step 4: Write the component test**

`components/event/create/wizard/theme/ThemePreviewModal.test.tsx`: mock `@/hooks/useWizardThemePreview` to return each state, and render the modal with the real `en` messages (follow an existing wizard component test's render helper).
- Loading shows the loading state.
- Failed shows "This theme can't be shown." and Pick theme still calls `onPick('gamos-002')`.
- Ready renders a mocked `ThemePreviewInvitation` (mock the module to a `<div data-testid="invitation" />`).
- Close calls `onClose`.
- `slug: null` renders nothing.

Add one integration test with the real `ThemePreviewInvitation`, the real `wizardPreviewLayout(THEME_PUBLIC_DTO)` and a `QueryClientProvider`. It asserts that the sample title and both place names (the host's and `Κτήμα`) are in the document. Mock only network hooks that would fetch (`useInvitationTypographyPresets`, `useInvitationFonts`); the sample event id fetches nothing else.

- [ ] **Step 5: Run the tests**

Run: `npx vitest run components/event/create/wizard/theme`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add hooks/useWizardThemePreview.ts components/event/create/wizard/theme/ThemePreviewInvitation.tsx components/event/create/wizard/theme/ThemePreviewModal.tsx components/event/create/wizard/theme/ThemePreviewModal.test.tsx components/admin/saveMyDate/themes/ThemeFeedSurface.tsx
git commit -m "KAN-345: full-screen invitation preview for a Save my date theme

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: The Theme step

**Files:**
- Modify: `components/manage/ThemePresetRadioGroup.tsx`
- Modify: `components/event/create/wizard/theme/ThemeStep.tsx`
- Test: `components/event/create/wizard/theme/ThemeStep.test.tsx` (create)

- [ ] **Step 1: Add a `below` slot to the radio group**

Add the prop `below?: (option: ThemeRadioOption) => ReactNode;`, documented as: "Drawn under each card, outside the radio (the arrow keys pass over it): the wizard's Preview button." Only when `below` is given, wrap each card:

```tsx
{below ? (
    <div className="flex flex-col gap-2">
        <ThemePresetOption {...sameProps} />
        {/* Under the card */}
        {below(option)}
    </div>
) : (
    <ThemePresetOption {...sameProps} />
)}
```

Keep the props in one `const optionProps = {...}` so they aren't written twice. Without `below`, the markup is exactly today's, so the Theme page and the feed sheet don't change visually.

- [ ] **Step 2: Rewrite `ThemeStep.tsx`**

Logic lives in the hook and the context; the component only draws:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

import { EventThemeStep } from '@/components/event/create/EventThemeStep';
import { ThemePreviewModal } from '@/components/event/create/wizard/theme/ThemePreviewModal';
import { CREATE_EVENT_WIZARD_HEADING_ID } from '@/components/event/create/wizard/createEventWizardIds';
import { InvitationFontFaces } from '@/components/manage/InvitationFontFaces';
import { ThemePresetRadioGroup } from '@/components/manage/ThemePresetRadioGroup';
import { LoadingState } from '@/components/ui/LoadingState';
import { readThemeChoice } from '@/lib/feedThemes';
import { themePreviewTitle } from '@/lib/eventTheme';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

export function ThemeStep() {
    const t = useTranslations('CreateEventPage.wizard');
    const tTheme = useTranslations('ManagePage.settings.theme');
    const { saveMyDateThemes: smd, title, error } = useCreateEventForm();
    const groupId = useId();
    const [previewSlug, setPreviewSlug] = useState<string | null>(null);

    return (
        <div className="flex flex-col gap-2">
            {/* Heading */}
            <h1 id={CREATE_EVENT_WIZARD_HEADING_ID} className="font-editorial text-[28px] leading-[1.15] tracking-[-0.02em] text-ink">
                {t('theme.heading')}
            </h1>
            <p className="text-[15px] text-[#6f6257]">{t('theme.line')}</p>

            {/* Themes */}
            {!smd.uses && <EventThemeStep showHint={false} />}
            {smd.uses && smd.isLoading && <LoadingState label={tTheme('loading')} className="mt-4 justify-start" />}
            {smd.uses && !smd.isLoading && (
                <section>
                    <InvitationFontFaces css={smd.fontFaces} />
                    <ThemePresetRadioGroup
                        options={smd.options}
                        labelledBy={groupId}
                        disabled={false}
                        size="large"
                        previewTitle={themePreviewTitle(title)}
                        onSelectAction={smd.select}
                        below={(option) => {
                            const slug = readThemeChoice(option.id)!;
                            return (
                                <button
                                    type="button"
                                    aria-label={t('theme.previewLabel', { name: option.label })}
                                    onClick={() => setPreviewSlug(slug)}
                                    className="mx-auto rounded-full px-3 py-1.5 text-[13px] font-medium text-ink underline-offset-2 hover:underline"
                                >
                                    {t('details.preview')}
                                </button>
                            );
                        }}
                    />
                    {error && (
                        <p role="alert" className="mt-3 text-xs text-rose-500">
                            {error}
                        </p>
                    )}
                </section>
            )}

            {/* Preview */}
            <ThemePreviewModal
                slug={previewSlug}
                name={previewSlug ? smd.nameOf(previewSlug) : ''}
                fontFaces={smd.fontFaces}
                onClose={() => setPreviewSlug(null)}
                onPick={(slug) => {
                    smd.select(`invitation:${slug}`);
                    setPreviewSlug(null);
                }}
            />
        </div>
    );
}
```

Clean-ups the reviewer will expect:
- The radio group needs a labelling element. Give the `<h1>` `id={groupId}`, or pass `CREATE_EVENT_WIZARD_HEADING_ID` as `labelledBy` and drop `useId`.
- Use `invitationThemeChoice(slug)` rather than the `` `invitation:${slug}` `` literal.
- Move the preview open/close state into a tiny hook, `useThemePreviewPick(select)`, returning `{ previewSlug, open, close, pick }`, because `CLAUDE.md` wants handlers out of components.
- Look at an existing small text button in the wizard (`DetailsPreview`) and copy its classes, so the Preview button matches.

- [ ] **Step 3: Write the component test**

Render `ThemeStep` inside a stubbed `CreateEventFormContext` value (the shape from Task 7). Cases:
1. With `uses: false`, `EventThemeStep` renders (mock it to a test id).
2. With `uses: true` and two options, both cards render; the first is `aria-checked="true"`; each has a "Preview" button with the aria-label "Preview Γάμος 00x".
3. Clicking "Preview Γάμος 002" opens the modal (mock `ThemePreviewModal` to show its `slug` and a Pick button). Picking calls `select('invitation:gamos-002')` and closes it.
4. The arrow keys move between the radios only (focus the first radio, press ArrowRight, and expect focus on the second radio, not on a Preview button).

- [ ] **Step 4: Run the tests**

Run: `npx vitest run components/event/create/wizard components/manage/ThemePresetRadioGroup`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add components/manage/ThemePresetRadioGroup.tsx components/event/create/wizard/theme/ThemeStep.tsx components/event/create/wizard/theme/ThemeStep.test.tsx hooks/useThemePreviewPick.ts
git commit -m "KAN-345: Save my date themes with a Preview on the wizard's Theme step

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: The feed's quiet retry and the notice

**Files:**
- Create: `hooks/usePendingFeedTheme.ts`
- Test: `hooks/usePendingFeedTheme.test.tsx`
- Create: `components/feed/PendingThemeNotice.tsx`
- Test: `components/feed/PendingThemeNotice.test.tsx`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx`

- [ ] **Step 1: Write the hook test**

Mock `@/hooks/useFeedLayout` (`{ themeSlug, document, revision, isLoaded }`) and `@/hooks/useFeedThemeSwitch` (`switchTo`). Use the real `lib/pendingFeedTheme` on jsdom localStorage.
1. With no entry, nothing happens and `showNotice` is false.
2. With an entry and the layout already on that theme, the entry is forgotten, `switchTo` is not called, and there is no notice.
3. With an entry and the layout on the plain look, `switchTo(slug)` is called once. When it resolves true, the entry is forgotten and there is no notice.
4. When it resolves false, `showNotice` is true. `dismiss()` forgets the entry and hides the notice.
5. Not a host: nothing happens.
6. Before `isLoaded`: nothing happens yet.
7. Re-renders don't call `switchTo` again (a ref guard).

- [ ] **Step 2: Run it and check it fails**

Run: `npx vitest run hooks/usePendingFeedTheme.test.tsx`
Expected: FAIL, because the module is missing.

- [ ] **Step 3: Write the hook**

```ts
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { useFeedLayout } from '@/hooks/useFeedLayout';
import { useFeedThemeSwitch } from '@/hooks/useFeedThemeSwitch';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { forgetPendingFeedTheme, readPendingFeedTheme } from '@/lib/pendingFeedTheme';

// A theme the wizard couldn't save before checkout (KAN-345): on the host's first feed visit it is tried again,
// quietly; only if that fails too does the feed say so, once.
export function usePendingFeedTheme(event: EventDetailResponseDto, isHost: boolean) {
    const layout = useFeedLayout(event, { enabled: isHost });
    const { switchTo } = useFeedThemeSwitch(event, layout);
    const tried = useRef(false);
    const [showNotice, setShowNotice] = useState(false);

    useEffect(() => {
        if (!isHost || !layout.isLoaded || tried.current) return;
        const slug = readPendingFeedTheme(event.id);
        if (!slug) return;
        tried.current = true;
        if (layout.themeSlug === slug) {
            forgetPendingFeedTheme(event.id);
            return;
        }
        void switchTo(slug).then((saved) => {
            if (saved) forgetPendingFeedTheme(event.id);
            else setShowNotice(true);
        });
    }, [isHost, layout.isLoaded, layout.themeSlug, event.id, switchTo]);

    const dismiss = useCallback(() => {
        forgetPendingFeedTheme(event.id);
        setShowNotice(false);
    }, [event.id]);

    return { showNotice, dismiss };
}
```

`useFeedLayout` is the same query the feed already reads (same key), so this adds no request. `useFeedEditorEnabled()` gates it the same way, so pass `enabled: isHost && useFeedEditorEnabled()`.

- [ ] **Step 4: Write `PendingThemeNotice.tsx`**

```tsx
'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AppLink } from '@/components/ui/AppLink';
import { routes } from '@/lib/routes';

type Props = { eventId: string; onDismiss: () => void };

// One line under the feed's top when the wizard's theme couldn't be applied (KAN-345), with a way to the Theme page.
export function PendingThemeNotice({ eventId, onDismiss }: Props) {
    const t = useTranslations('FeedPage');
    return (
        <div role="status" className="mx-4 mt-3 flex items-center gap-3 rounded-2xl bg-surface-muted px-4 py-3 text-sm text-ink">
            {/* Message */}
            <p className="min-w-0 flex-1">{t('themeNotApplied.text')}</p>

            {/* Actions */}
            <AppLink href={routes.events.manage(eventId, { section: 'theme' })} onClick={onDismiss} className="shrink-0 font-semibold underline-offset-2 hover:underline">
                {t('themeNotApplied.pick')}
            </AppLink>
            <button type="button" aria-label={t('close')} onClick={onDismiss} className="-mr-1 shrink-0 rounded-full p-1 text-ink-muted hover:text-ink">
                <X className="size-4" aria-hidden />
            </button>
        </div>
    );
}
```

Check:
- The real `AppLink` path and the exact Theme page link: grep `routes.events.manage(` with `'theme'` to see whether it is `tab` or `section`.
- That `lucide-react` is the app's icon set; if not, use the one `Header.tsx` uses.
- The token classes (`bg-surface-muted`, `text-ink-muted`) against the ones used nearby.

- [ ] **Step 5: Write the notice test**

It renders the text and the link, with the link's href going to the Theme page. Clicking the link calls `onDismiss`, and clicking Close calls `onDismiss`.

- [ ] **Step 6: Wire it into the feed**

In `FeedPageContent.tsx`, call `const pendingTheme = usePendingFeedTheme(event, isHost);` and draw the notice for hosts, right above the feed's top block (look for the first child under the header in the returned JSX), with a JSX comment `{/* Theme notice */}`:

```tsx
{isHost && pendingTheme.showNotice && <PendingThemeNotice eventId={eventId} onDismiss={pendingTheme.dismiss} />}
```

- [ ] **Step 7: Run the tests**

Run: `npx vitest run hooks/usePendingFeedTheme.test.tsx components/feed/PendingThemeNotice.test.tsx app/\(main\)/\(app\)/\(event\)/events/\[eventId\]/feed`
Expected: PASS. If `FeedPageContent.test.tsx` mocks hooks module by module, add `vi.mock('@/hooks/usePendingFeedTheme', () => ({ usePendingFeedTheme: () => ({ showNotice: false, dismiss: vi.fn() }) }))`.

- [ ] **Step 8: Commit**

```bash
git add hooks/usePendingFeedTheme.ts hooks/usePendingFeedTheme.test.tsx components/feed/PendingThemeNotice.tsx components/feed/PendingThemeNotice.test.tsx "app/(main)/(app)/(event)/events/[eventId]/feed/FeedPageContent.tsx"
git commit -m "KAN-345: retry the wizard's theme on the feed, then say so once

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Stories

**Files:**
- Create: `components/event/create/wizard/theme/ThemeStep.stories.tsx`
- Create: `components/event/create/wizard/theme/ThemePreviewModal.stories.tsx`
- Create: `components/feed/PendingThemeNotice.stories.tsx`

Follow `docs/storybook.md` and the memory note "Storybook tags not through a spread": write the `visual-*` tags on each story itself. Use the staging theme art in `.storybook/assets/themes/` and `.storybook/stagingThemes.ts` (never a photo background). Look at `components/event/create/wizard/CreateEventWizard.stories.tsx` for how the wizard context is stubbed.

- [ ] **Step 1:** `ThemeStep.stories.tsx` gets two stories, `SaveMyDateThemes` (two staging wedding themes, first picked) and `WallPresets` (today's step). Tag both for phone and desktop the way the wizard stories are tagged.
- [ ] **Step 2:** `ThemePreviewModal.stories.tsx` gets `Ready` (the staging Γάμος 001 public DTO, built from `.storybook/stagingThemes.ts`, on the sample event, with the host's title "Μαρία & Γιάννης"), `Loading` and `Failed`. Seed the query cache for `invitationThemeKeys.publicTheme(slug)` so nothing fetches.
- [ ] **Step 3:** `PendingThemeNotice.stories.tsx` gets `Default`.
- [ ] **Step 4:** Run `npx storybook build --test` (or the project's story test script from `docs/storybook.md`), then open each story in the browser pane at phone and desktop width to check it. Never `preview_start {name}`; use `preview_start {url}` only.
- [ ] **Step 5: Commit**

```bash
git add components/event/create/wizard/theme/ThemeStep.stories.tsx components/event/create/wizard/theme/ThemePreviewModal.stories.tsx components/feed/PendingThemeNotice.stories.tsx
git commit -m "KAN-345: stories for the theme step, preview and notice

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 14: Checks, review and PR

- [ ] **Step 1:** Run `npx tsc --noEmit`, `npx eslint .`, `npx vitest run` and `npx next build --webpack`. All must be clean. Fix any lint errors.
- [ ] **Step 2:** Revert any `AGENTS.md` block a local dev run added (memory note "next dev edits AGENTS.md").
- [ ] **Step 3:** Check the routes against `docs/seo-guidelines.md`. No route changes, so expect nothing; say so in the PR.
- [ ] **Step 4:** Look at it in the browser pane on the local app (`preview_start {url: "http://localhost:3000/"}`). Open the wizard as a wedding on a Save my date plan, open Preview on two themes, pick one from the preview, and go back and forth between steps. Check phone (375) and desktop widths. The checkout itself is checked on staging after merge.
- [ ] **Step 5:** Push and open a PR into `staging`, titled `KAN-345: Save my date theme and invitation preview in the creation wizard`. The body covers:
  - a summary;
  - the approved copy table;
  - the old form staying as it is;
  - the checks;
  - the staging test to run after merge: create a wedding with Save my date in the wizard, preview, pick Γάμος 002, pay with a test card, land on a feed on Γάμος 002 with the church and glasses in Places.

  End the body with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- [ ] **Step 6:** Follow the PR with the `ccd_pr` tools. Never tick the visual approve box, and never merge with `--admin`. When the visual check is red, send the owner the report link.

---

## Self-review notes

- Spec coverage:
  - who gets it: Tasks 3 and 7;
  - only Save my date cards, first picked: Tasks 5 and 11;
  - pick kept in the draft: Task 4;
  - preview: Tasks 8, 10 and 11;
  - save before checkout: Tasks 6 and 7;
  - withdrawn goes back to the step: Task 7;
  - failure remembered and retried, notice: Tasks 2 and 12;
  - old form untouched: Tasks 3 and 7 (`isWizard`);
  - copy: Task 9;
  - stories: Task 13;
  - staging check: Task 14.
- A withdrawn theme shows the existing API error message (Task 7). No other new wording.
- Type names used across tasks: `FeedLayoutState`, `FeedThemeSwitchDeps`, `saveFeedLayoutSwitch` (Task 1); `saveDraftFeedTheme` / `DraftFeedThemeResult` (Task 6); `WizardSaveMyDateThemes` (Task 5); `wizardPreviewEvent` / `wizardPreviewLayout` / `WIZARD_PREVIEW_EVENT_ID` (Task 8).
