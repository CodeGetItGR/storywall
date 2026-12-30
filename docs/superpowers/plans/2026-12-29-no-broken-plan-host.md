# No broken plan on sale, host and guest screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A host on a plan without Posts is asked for the date and not the place, can pay after the plan is hidden, and shows the gift account to anyone who opens the invitation.

**Architecture:** The date and the place become two questions, `planAsksDate` and `planAsksVenue`, read from the plan's own requirements. The event's own plan comes with its billing details, through one helper that falls back to the public list. Everything works with the backend that is live today, because the frontend goes first.

**Tech Stack:** Next.js App Router, TanStack Query, next-intl, Vitest, Storybook (storywall).

**Spec:** [2026-12-29-no-broken-plan-on-sale-design.md](../specs/2026-12-29-no-broken-plan-on-sale-design.md)

**The set, in building order:** [modules that bring modules](2026-12-29-modules-bring-modules.md),
[backend](2026-12-29-no-broken-plan-backend.md), this plan and [admin](2026-12-29-no-broken-plan-admin.md), then
[check and release](2026-12-29-plan-rules-check-and-release.md).

## Rules for every task

- Not merged before the December release is live. Push only when the owner says so.
- Test first: write it, see it fail, write the code, see it pass, commit by file name. Never `git add -A`, never a bare `git stash`.
- Only the approved words, in both languages. Everything else reuses a key that exists.
- No plain logic in components: it goes to a hook or `lib/`. A JSX comment above every section. Class lists with `cn()`.
- Never `npm run dev` here. The dev server is `npx next dev --webpack -p <port>`; `git checkout -- AGENTS.md` after it.

---

## Part 2, frontend: host and guest screens (tasks F1 to F15)

Repo: storywall, worktree `C:/Users/User/WebstormProjects/storywall/.claude/worktrees/practical-shtern-763af3`. Every command runs there.

- Line numbers are those of commit 5b54e58d. Earlier tasks move some of them, so match on the quoted lines.
- The frontend goes live before the backend. Every new field may be missing: `billing.plan`, `giftAccount`, and a plan's
  `requirements.needsSchedule: true` for an invitation plan. Without them every screen here does what it does today. F8, F10, F11 and F12 need nothing new from the backend, so they show as soon as the frontend is live.
- No new words. Every label used here is already in `messages/en.json` and `messages/el.json`.
- `eslint` prints two warnings that are on staging today: `components/manage/ThemePicker.test.tsx:22` and
  `components/plan/UsagePanel.tsx:32`. Anything else is new.
- Order: F1 to F13, then F15, then F14, which also runs the full checks. Real needs: F2, F3, F4, F13, F14 and F15 need F1.
  F6 and F8 need F5. F7 needs F6. F9, F10 and F15 need F8. F12 needs F11 (same files). No admin task (D, E) is needed first.
- F6 and F7 are two commits that must reach staging in the same pull request.
- The admin tasks of part 2 also edit `lib/api/types.ts`, and E14 uses F6's `planAsksDate` and `planAsksVenue`. The edits
  don't overlap.

| Word | Means |
|---|---|
| lite plan | a plan without Posts (`requirements.takesGuests === false`): photo QR, wishbook, both, or the invitation alone |
| the invitation | the module `save_my_date` |
| draft | an event that isn't paid for yet |

---

### Task F1: The event's own plan

**Files:**
- Create: `lib/ownPlan.ts`
- Modify: `lib/api/types.ts:1280-1284, 2545-2549`
- Test: `lib/ownPlan.test.ts`

- [ ] **Step 1: Write the failing test**

`lib/ownPlan.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import type { PlanTierResponseDto } from '@/lib/api/types';
import { eventOwnPlan } from '@/lib/ownPlan';

const plan = (code: string, scope: 'EVENT' | 'ACCOUNT' = 'EVENT') => ({ id: `${scope}-${code}`, code, scope }) as PlanTierResponseDto;

describe('eventOwnPlan', () => {
    it('is the plan billing names, even when the public list has left it out', () => {
        const hidden = plan('HIDDEN');
        expect(eventOwnPlan([plan('START')], { planTierCode: 'HIDDEN', plan: hidden })).toBe(hidden);
    });

    it('is looked up by code when billing sends no plan, as an older backend does', () => {
        const start = plan('START');
        expect(eventOwnPlan([plan('START', 'ACCOUNT'), start], { planTierCode: 'START' })).toBe(start);
        expect(eventOwnPlan([start], { planTierCode: 'START', plan: null })).toBe(start);
    });

    it('is null when neither knows it, and before billing loads', () => {
        expect(eventOwnPlan([plan('START')], { planTierCode: 'HIDDEN' })).toBeNull();
        expect(eventOwnPlan([plan('START')], undefined)).toBeNull();
    });
});
```

- [ ] **Step 2: Run it, see it fail**

`npx vitest run lib/ownPlan.test.ts`
Expected: `Failed to resolve import "@/lib/ownPlan"`.

- [ ] **Step 3: Write the code**

`lib/ownPlan.ts`:

```ts
import type { EventBillingResponseDto, PlanTierResponseDto } from '@/lib/api/types';

// The plan an event is on. Billing sends it whatever became of the plan; the public list leaves out a hidden or
// archived one. The list is the fallback for a backend that doesn't send it yet.
export function eventOwnPlan(
    plans: PlanTierResponseDto[],
    billing: Pick<EventBillingResponseDto, 'plan' | 'planTierCode'> | null | undefined,
): PlanTierResponseDto | null {
    return billing?.plan ?? plans.find((plan) => plan.scope === 'EVENT' && plan.code === billing?.planTierCode) ?? null;
}
```

`lib/api/types.ts:2546-2549`, the end of `EventBillingResponseDto`. Old:

```ts
    // When the media above the storage limit will be deleted after a withdrawal
    // or lost chargeback lowered the limit. Null when nothing is scheduled.
    storageTrimDueAt: string | null;
}
```

New:

```ts
    // When the media above the storage limit will be deleted after a withdrawal
    // or lost chargeback lowered the limit. Null when nothing is scheduled.
    storageTrimDueAt: string | null;
    // The event's own plan, also when it is hidden or archived: GET /api/config leaves those out. Missing from an
    // older backend. Read it through eventOwnPlan.
    plan?: PlanTierResponseDto | null;
}
```

`lib/api/types.ts:1282-1284`, the end of `PublicFeedDto`. Old:

```ts
    // When the event was made, for the ready invitation of new events. Missing from an older backend.
    createdAt?: string | null;
}
```

New:

```ts
    // When the event was made, for the ready invitation of new events. Missing from an older backend.
    createdAt?: string | null;
    // The couple's bank account, only on an invitation without posts whose Gift account section is shown. Null or
    // missing everywhere else.
    giftAccount?: Pick<EventGiftAccountResponseDto, 'iban' | 'accountHolder' | 'bankName' | 'note'> | null;
}
```

- [ ] **Step 4: Run it, see it pass**

`npx vitest run lib/ownPlan.test.ts && npx tsc --noEmit`

- [ ] **Step 5: Commit**

```bash
git add lib/ownPlan.ts lib/ownPlan.test.ts lib/api/types.ts
git commit -m "Read an event's own plan from its billing details

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F2: The Overview of an unpaid event on a hidden plan

Needs F1.

**Files:**
- Modify: `hooks/useEventOverviewPlan.ts:3-17, 40-45, 98`
- Test: `hooks/useEventOverviewPlan.test.ts`

The plan, its length and price, and the Pay button's total all come from `currentPlan` here, so nothing else on the
Overview changes. This screen reads billing for drafts only, so a live event keeps the lookup by code and finds no hidden
plan. F15 gives it the plan's name.

- [ ] **Step 1: Write the failing test**

`hooks/useEventOverviewPlan.test.ts:7-10`. Old:

```ts
const billing = vi.hoisted(() => ({ addons: [] as { code: string }[] }));
vi.mock('@/hooks/useBilling', () => ({
    useEventBilling: () => ({ data: { coverageOptionId: 'o1', addons: billing.addons }, isLoading: false }),
}));
```

New:

```ts
const billing = vi.hoisted(() => ({ addons: [] as { code: string }[], plan: undefined as unknown }));
vi.mock('@/hooks/useBilling', () => ({
    useEventBilling: () => ({ data: { coverageOptionId: 'o1', addons: billing.addons, plan: billing.plan }, isLoading: false }),
}));
```

Lines 31-34. Old:

```ts
    afterEach(() => {
        vi.useRealTimers();
        billing.addons = [];
    });
```

New:

```ts
    afterEach(() => {
        vi.useRealTimers();
        billing.addons = [];
        billing.plan = undefined;
    });
```

Add after the last test (line 111), inside the `describe`:

```ts
    // A hidden or archived plan isn't in the public list, and its unpaid events can still be paid for.
    describe('a draft whose plan left the public list', () => {
        const draftOverview = (planTiers: PlanTierResponseDto[]) => {
            const eventUsage = { planTier: 'START' } as EventUsageResponseDto;
            return renderHook(() =>
                useEventOverviewPlan({ eventId: 'e1', eventStatus: 'DRAFT', eventUsage, planTiers, paidServices: [], modules: [], eventModules: [] }),
            ).result;
        };

        it('takes the plan, its length and its price from billing', () => {
            const hidden = { ...plans[0], name: 'Start', isPublic: false, campaignDiscountPercent: null };
            billing.plan = hidden;
            const result = draftOverview([]);
            expect(result.current.currentPlan).toBe(hidden);
            expect(result.current.currentOption?.id).toBe('o1');
            expect(result.current.durationUnavailable).toBe(false);
            expect(result.current.activationTotal).toBe(10_000);
        });

        it('says the length is gone when it was retired', () => {
            billing.plan = { ...plans[0], isPublic: false, initialOptions: [] };
            const result = draftOverview([]);
            expect(result.current.durationUnavailable).toBe(true);
            expect(result.current.activationTotal).toBeNull();
        });

        it('works its price out again when a campaign starts', () => {
            vi.useFakeTimers();
            vi.setSystemTime(new Date('2026-11-03T10:00:00Z'));
            billing.plan = { ...plans[0], isPublic: false };
            const result = draftOverview([]);
            expect(result.current.activationTotal).toBe(10_000);

            act(() => {
                vi.advanceTimersByTime(30_000);
            });
            expect(result.current.activationTotal).toBe(8_000);
        });

        it('has no plan while the backend sends none', () => {
            expect(draftOverview([]).current.currentPlan).toBeUndefined();
        });
    });
```

- [ ] **Step 2: Run it, see it fail**

`npx vitest run hooks/useEventOverviewPlan.test.ts`
Expected: the first three new tests fail (`currentPlan` is `undefined`, the total is `null`); the rest pass.

- [ ] **Step 3: Write the code**

`hooks/useEventOverviewPlan.ts:40-45`. Old:

```ts
    const billing = useEventBilling(eventId, eventStatus === 'DRAFT');
    // The draft's price changes when a campaign starts or ends, so it is worked out again then.
    const planTiers = useCampaignPriceClock(allPlanTiers) ?? allPlanTiers;

    return useMemo(() => {
        const currentPlan = eventUsage ? findPlanByCode(planTiers, 'EVENT', eventUsage.planTier) : undefined;
```

New:

```ts
    const billing = useEventBilling(eventId, eventStatus === 'DRAFT');
    // A draft keeps its plan after the plan is hidden or archived; the public list doesn't.
    const ownPlan = billing.data?.plan ?? null;
    const planSource = useMemo(() => (ownPlan ? [ownPlan] : allPlanTiers), [allPlanTiers, ownPlan]);
    // The draft's price changes when a campaign starts or ends, so it is worked out again then.
    const planTiers = useCampaignPriceClock(planSource) ?? planSource;

    return useMemo(() => {
        const listedPlan = eventUsage ? findPlanByCode(planTiers, 'EVENT', eventUsage.planTier) : undefined;
        const currentPlan = ownPlan ?? listedPlan;
```

Lines 55-57. Old:

```ts
        // The draft's duration comes from the billing view; the event response
        // doesn't carry it. Public plans list live durations only, so a
        // duration retired since it was picked is simply not found.
```

New:

```ts
        // The draft's duration comes from the billing view; the event response
        // doesn't carry it. A plan lists live durations only, so a duration
        // retired since it was picked is simply not found.
```

Line 98. Old:

```ts
    }, [billing.data, billing.isLoading, eventModules, eventStatus, eventUsage, modules, paidServices, planTiers]);
```

New:

```ts
    }, [billing.data, billing.isLoading, eventModules, eventStatus, eventUsage, modules, ownPlan, paidServices, planTiers]);
```

`planTiers` stays in the list: the clock gives a new array when a campaign starts or ends, and that is what works the
price out again. `eventOwnPlan` isn't used here because a live event has no billing on this screen and is looked up by
`eventUsage.planTier`.

- [ ] **Step 4: Run it, see it pass**

`npx vitest run hooks/useEventOverviewPlan.test.ts "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx" && npx eslint hooks/useEventOverviewPlan.ts hooks/useEventOverviewPlan.test.ts && npx tsc --noEmit`

- [ ] **Step 5: Commit**

```bash
git add hooks/useEventOverviewPlan.ts hooks/useEventOverviewPlan.test.ts
git commit -m "Show an unpaid event its plan after the plan is hidden

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F3: Billing and the Add-ons page on a hidden plan

Needs F1. The Add-ons page of a paid event goes empty today once its plan leaves the public list.

**Files:**
- Create: `app/(main)/(app)/(event)/events/[eventId]/settings/addons/EventAddonsSettingsBoundary.test.tsx`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/settings/addons/EventAddonsSettingsBoundary.tsx:17, 38-41`
- Modify: `hooks/useEventBillingPanel.ts:12, 28`
- Test: `hooks/useEventBillingPanel.test.tsx`

- [ ] **Step 1: Write the failing tests**

`EventAddonsSettingsBoundary.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import EventAddonsSettingsBoundary from './EventAddonsSettingsBoundary';

const mocks = vi.hoisted(() => ({
    billing: {} as Record<string, unknown>,
    planTiers: [] as unknown[],
    featureAddons: vi.fn((_args: { plan: unknown }) => ({ isOffered: false, isLoading: false, modulesFailed: false })),
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({
        isLoading: false,
        error: null,
        refetch: vi.fn(),
        data: { planTiers: mocks.planTiers, paidServices: [{ code: 'STORAGE_5GB', kind: 'STORAGE_PACK', planTierIds: ['plan-hidden'] }] },
    }),
}));
vi.mock('@/hooks/useBilling', () => ({ useEventBilling: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: mocks.billing }) }));
vi.mock('@/hooks/useFeatureAddons', () => ({ useFeatureAddons: mocks.featureAddons }));
vi.mock('@/hooks/usePurchaseBlock', () => ({ usePurchaseBlock: () => null }));
vi.mock('@/providers/EventProvider', () => ({ useRouteEventId: () => 'e1' }));
vi.mock('@/components/plan/AddonsSettingsSkeleton', () => ({ AddonsSettingsSkeleton: () => null }));
vi.mock('@/components/plan/FeatureAddonsSection', () => ({ FeatureAddonsSection: () => null }));
vi.mock('@/components/plan/StoragePackPurchase', () => ({
    StoragePackPurchase: ({ services }: { services: { code: string }[] }) => <p>{services.map((service) => service.code).join(',')}</p>,
}));
vi.mock('@/components/ui/BackButton', () => ({ BackButton: () => null }));

const hidden = { id: 'plan-hidden', code: 'HIDDEN', scope: 'EVENT', moduleKeys: ['posts'] };

describe('EventAddonsSettingsBoundary', () => {
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
        mocks.planTiers = [];
    });

    it("sells a paid event its plan's add-ons after the plan left the public list", () => {
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [], plan: hidden };
        render(<EventAddonsSettingsBoundary />);

        expect(screen.getByText('STORAGE_5GB')).toBeInTheDocument();
        expect(mocks.featureAddons).toHaveBeenCalledWith(expect.objectContaining({ plan: hidden }));
    });

    it('finds the plan by code while the backend sends none', () => {
        mocks.planTiers = [hidden];
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [] };
        render(<EventAddonsSettingsBoundary />);

        expect(screen.getByText('STORAGE_5GB')).toBeInTheDocument();
    });
});
```

`hooks/useEventBillingPanel.test.tsx`, inside `describe('feature add-ons (KAN-82)')`, after the test at lines 190-197:

```tsx
        it('reads the plan from billing once the plan left the public list', () => {
            mocks.useAppConfig.mockReturnValue(queryResult({ ...config, planTiers: [] }));
            mocks.useEventBilling.mockReturnValue(queryResult({ ...billingData, plan }));

            const { result } = renderHook(() => useEventBillingPanel('event-1', { canPurchase: true }));

            expect(result.current.currentPlan).toBe(plan);
            expect(result.current.derived?.hasFeatureAddons).toBe(true);
        });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run hooks/useEventBillingPanel.test.tsx "app/(main)/(app)/(event)/events/[eventId]/settings/addons/EventAddonsSettingsBoundary.test.tsx"`
Expected: "sells a paid event ..." can't find `STORAGE_5GB`; "reads the plan from billing ..." gets `null`.

- [ ] **Step 3: Write the code**

`EventAddonsSettingsBoundary.tsx:17`. Old, then new:

```ts
import { scopedPlans } from '@/lib/planTiers';
```

```ts
import { eventOwnPlan } from '@/lib/ownPlan';
```

Lines 38-41. Old:

```ts
    const currentPlan = useMemo(
        () => scopedPlans(appConfig.data?.planTiers ?? [], 'EVENT').find((plan) => plan.code === data?.planTierCode) ?? null,
        [appConfig.data?.planTiers, data?.planTierCode],
    );
```

New:

```ts
    const currentPlan = useMemo(() => eventOwnPlan(appConfig.data?.planTiers ?? [], data), [appConfig.data?.planTiers, data]);
```

`hooks/useEventBillingPanel.ts:12`. Old, then new:

```ts
import { scopedPlans } from '@/lib/planTiers';
```

```ts
import { eventOwnPlan } from '@/lib/ownPlan';
import { scopedPlans } from '@/lib/planTiers';
```

Line 28. Old, then new:

```ts
    const currentPlan = useMemo(() => eventPlans.find((plan) => plan.code === data?.planTierCode) ?? null, [data?.planTierCode, eventPlans]);
```

```ts
    const currentPlan = useMemo(() => eventOwnPlan(eventPlans, data), [data, eventPlans]);
```

Line 43 stays: upgrade targets are plans on sale.

- [ ] **Step 4: Run them, see them pass**

Same command as step 2, then `npx eslint hooks/useEventBillingPanel.ts "app/(main)/(app)/(event)/events/[eventId]/settings/addons" && npx tsc --noEmit`.

- [ ] **Step 5: Commit**

```bash
git add hooks/useEventBillingPanel.ts hooks/useEventBillingPanel.test.tsx "app/(main)/(app)/(event)/events/[eventId]/settings/addons/EventAddonsSettingsBoundary.tsx" "app/(main)/(app)/(event)/events/[eventId]/settings/addons/EventAddonsSettingsBoundary.test.tsx"
git commit -m "Keep Billing and Add-ons working on a hidden plan

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F4: The other screens that look the event's plan up by code

Needs F1. These four read billing already and lose the plan the same way: the checkout review page ends in "invalid", the
feed editor's Premium tiles and Publish's add-on step offer nothing, and "Given as a gift" disappears.

**Files:**
- Modify: `app/(main)/(app)/(event)/events/[eventId]/checkout/review/CheckoutReviewBoundary.tsx:28-29, 88`
- Modify: `hooks/useFeedModuleTiles.ts:11, 24`
- Modify: `hooks/useGiftSection.ts:7, 27`
- Modify: `lib/invitation/addonStep.ts:16-17, 35-38, 43, 57`
- Create: `hooks/useFeedModuleTiles.test.tsx`
- Test: `CheckoutReviewBoundary.test.tsx`, `hooks/useGiftSection.test.tsx`, `lib/invitation/addonStep.test.ts`

- [ ] **Step 1: Write the failing tests**

`CheckoutReviewBoundary.test.tsx:6-9`. Old:

```tsx
const mocks = vi.hoisted(() => ({
    storageMutate: vi.fn(),
    navigateToCheckout: vi.fn(),
}));
```

New:

```tsx
const mocks = vi.hoisted(() => {
    const basic = { code: 'BASIC', name: 'Basic', scope: 'EVENT', sortOrder: 0, priceCurrency: 'EUR' };
    return {
        basic,
        planTiers: [basic] as object[],
        billing: { planTierCode: 'BASIC' } as Record<string, unknown>,
        storageMutate: vi.fn(),
        navigateToCheckout: vi.fn(),
    };
});
```

Line 31. Old, then new:

```tsx
            planTiers: [{ code: 'BASIC', name: 'Basic', scope: 'EVENT', sortOrder: 0, priceCurrency: 'EUR' }],
```

```tsx
            planTiers: mocks.planTiers,
```

Line 42. Old, then new:

```tsx
        useEventBilling: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: { planTierCode: 'BASIC' } }),
```

```tsx
        useEventBilling: () => ({ isLoading: false, error: null, refetch: vi.fn(), data: mocks.billing }),
```

Lines 110-113. Old:

```tsx
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.storageMutate.mockResolvedValue({ orderId: 'order-1', redirectUrl: 'https://pay.example/1' });
    });
```

New:

```tsx
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.planTiers = [mocks.basic];
        mocks.billing = { planTierCode: 'BASIC' };
        mocks.storageMutate.mockResolvedValue({ orderId: 'order-1', redirectUrl: 'https://pay.example/1' });
    });
```

Add after the test at lines 115-121:

```tsx
    it('still opens when the event is on a plan that left the public list', () => {
        mocks.planTiers = [];
        mocks.billing = { planTierCode: 'BASIC', plan: mocks.basic };
        render(<CheckoutReviewBoundary />);

        expect(screen.getByText('items.storagePack')).toBeInTheDocument();
    });
```

`hooks/useFeedModuleTiles.test.tsx`:

```tsx
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useFeedModuleTiles } from '@/hooks/useFeedModuleTiles';
import { defaultFeedLayout } from '@/lib/feedLayout';

const mocks = vi.hoisted(() => ({
    planTiers: [] as unknown[],
    billing: {} as Record<string, unknown>,
    // The wishbook, sold as an add-on on this one plan.
    wishbook: {
        id: 'svc-WISHBOOK',
        code: 'WISHBOOK',
        kind: 'MODULE_UNLOCK',
        isAssignable: true,
        isPublic: true,
        grantsModuleKey: 'wishbook',
        planTierIds: ['plan-hidden'],
        sortOrder: 0,
    },
}));

vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({
        data: { planTiers: mocks.planTiers, paidServices: [mocks.wishbook], modules: [{ moduleKey: 'wishbook', isEnabled: true, sortOrder: 0 }] },
    }),
}));
vi.mock('@/hooks/useBilling', () => ({ useEventBilling: () => ({ data: mocks.billing }) }));

const hidden = { id: 'plan-hidden', code: 'HIDDEN', scope: 'EVENT', moduleKeys: ['posts'] };
const buysWishbook = [{ module: 'wishbook', action: 'buy', addonCode: 'WISHBOOK' }];

function tiles() {
    return renderHook(() => useFeedModuleTiles(defaultFeedLayout(), { id: 'e1', modules: [] }, true)).result.current;
}

describe('useFeedModuleTiles', () => {
    it("sells the add-ons of the event's plan after the plan left the public list", () => {
        mocks.planTiers = [];
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [], plan: hidden };
        expect(tiles()).toEqual(buysWishbook);
    });

    it('finds the plan by code while the backend sends none', () => {
        mocks.planTiers = [hidden];
        mocks.billing = { eventStatus: 'ACTIVE', planTierCode: 'HIDDEN', addons: [] };
        expect(tiles()).toEqual(buysWishbook);
    });
});
```

`hooks/useGiftSection.test.tsx`, after the test at lines 31-34:

```tsx
    it('offers it on a giftable plan that left the public list', () => {
        mocks.billing = { data: { planTierCode: 'GOLD', plan: plans[0] }, isLoading: false };
        const { result } = renderHook(() =>
            useGiftSection('event-1', { isPrimaryHost: true, eventModules: coHosts, planTiers: [], plansLoading: false }),
        );
        expect(result.current.available).toBe(true);
    });
```

`lib/invitation/addonStep.test.ts`, inside `describe('invitationAddonStep')`, after the test at lines 116-119:

```ts
    it('reads the plan from billing once the plan left the public list', () => {
        const hidden = { ...sources(), planTiers: [] };
        expect(invitationAddonStep(hidden, true)).toBeNull();
        expect(invitationAddonStep({ ...hidden, billing: { ...hidden.billing, plan: lite } }, true)?.saveMyDate.service).toBe(saveMyDate);
    });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run hooks/useFeedModuleTiles.test.tsx hooks/useGiftSection.test.tsx lib/invitation/addonStep.test.ts "app/(main)/(app)/(event)/events/[eventId]/checkout/review/CheckoutReviewBoundary.test.tsx"`
Expected: four tests fail, the one in each file that hides the plan from the public list. "finds the plan by code ..." passes
already, as do the rest.

- [ ] **Step 3: Write the code**

`CheckoutReviewBoundary.tsx:28-29`. Old, then new:

```ts
import { INCIDENT_MODE } from '@/lib/incident';
import { scopedPlans } from '@/lib/planTiers';
```

```ts
import { INCIDENT_MODE } from '@/lib/incident';
import { eventOwnPlan } from '@/lib/ownPlan';
import { scopedPlans } from '@/lib/planTiers';
```

Line 88. Old, then new:

```ts
    const currentPlan = plans.find((plan) => plan.code === billing.data?.planTierCode) ?? null;
```

```ts
    const currentPlan = eventOwnPlan(plans, billing.data);
```

`hooks/useFeedModuleTiles.ts:11`. Old, then new:

```ts
import { scopedPlans } from '@/lib/planTiers';
```

```ts
import { eventOwnPlan } from '@/lib/ownPlan';
```

Line 24. Old, then new:

```ts
        const plan = scopedPlans(appConfig.data?.planTiers ?? [], 'EVENT').find((item) => item.code === billing.data?.planTierCode) ?? null;
```

```ts
        const plan = eventOwnPlan(appConfig.data?.planTiers ?? [], billing.data);
```

`hooks/useGiftSection.ts:7`. Old, then new:

```ts
import { isPlanGiftable } from '@/lib/gift';
```

```ts
import { isPlanGiftable } from '@/lib/gift';
import { eventOwnPlan } from '@/lib/ownPlan';
```

Line 27. Old, then new:

```ts
    const plan = planTiers.find((tier) => tier.scope === 'EVENT' && tier.code === billing.data?.planTierCode);
```

```ts
    const plan = eventOwnPlan(planTiers, billing.data);
```

`lib/invitation/addonStep.ts:16-17`. Old, then new:

```ts
import { publicAssignableModuleUnlocks } from '@/lib/planModules';
import { getOptionPriceDetails, scopedPlans } from '@/lib/planTiers';
```

```ts
import { eventOwnPlan } from '@/lib/ownPlan';
import { publicAssignableModuleUnlocks } from '@/lib/planModules';
import { getOptionPriceDetails } from '@/lib/planTiers';
```

Delete lines 35-38 (nothing else uses it):

```ts
export function eventPlan(planTiers: PlanTierResponseDto[], planTierCode: string | null | undefined): PlanTierResponseDto | null {
    return scopedPlans(planTiers, 'EVENT').find((plan) => plan.code === planTierCode) ?? null;
}

```

Line 43. Old, then new:

```ts
    billing: Pick<EventBillingResponseDto, 'eventStatus' | 'planTierCode' | 'addons' | 'orders'>;
```

```ts
    billing: Pick<EventBillingResponseDto, 'eventStatus' | 'planTierCode' | 'plan' | 'addons' | 'orders'>;
```

Line 57. Old, then new:

```ts
        plan: eventPlan(sources.planTiers, sources.billing.planTierCode),
```

```ts
        plan: eventOwnPlan(sources.planTiers, sources.billing),
```

- [ ] **Step 4: Run them, see them pass**

Same command as step 2, plus the upgrade form's tests and types:
`npx vitest run "app/(main)/(app)/(event)/events/[eventId]/checkout/review" lib/invitation && npx eslint hooks/useFeedModuleTiles.ts hooks/useGiftSection.ts lib/invitation/addonStep.ts "app/(main)/(app)/(event)/events/[eventId]/checkout/review" && npx tsc --noEmit`

- [ ] **Step 5: Commit**

```bash
git add hooks/useFeedModuleTiles.ts hooks/useFeedModuleTiles.test.tsx hooks/useGiftSection.ts hooks/useGiftSection.test.tsx lib/invitation/addonStep.ts lib/invitation/addonStep.test.ts "app/(main)/(app)/(event)/events/[eventId]/checkout/review/CheckoutReviewBoundary.tsx" "app/(main)/(app)/(event)/events/[eventId]/checkout/review/CheckoutReviewBoundary.test.tsx"
git commit -m "Find a hidden plan in checkout review, gifts and add-on offers

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F5: Date and place fields that can leave out the place

Three forms draw these fields: the create flow, a draft's popup and the upgrade. They all get the flag here; F6, F8 and F9 set it.

**Files:**
- Create: `components/event/create/EventScheduleVenueFields.test.tsx`
- Modify: `components/event/create/EventScheduleVenueFields.tsx:13-15, 37-38, 95-131`

- [ ] **Step 1: Write the failing test**

`components/event/create/EventScheduleVenueFields.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EventScheduleVenueFields } from '@/components/event/create/EventScheduleVenueFields';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useContentLimits', () => ({ useContentLimits: () => ({}) }));
vi.mock('@/hooks/useCreateEventFieldLabels', () => ({
    useCreateEventFieldLabels: () => ({ title: 'title', startAt: 'startAt', locationName: 'locationName' }),
}));
vi.mock('@/components/event/create/EventTimezoneField', () => ({ EventTimezoneField: () => <p>time zone</p> }));
vi.mock('@/components/ui/DateTimeField', () => ({
    DateTimeField: ({ value }: { value: string }) => <input aria-label="date" value={value} readOnly />,
}));

function renderFields(props: Partial<ComponentProps<typeof EventScheduleVenueFields>> = {}) {
    render(
        <EventScheduleVenueFields
            eventType="WEDDING"
            startAt="2027-06-12T18:00"
            startAtMin="2027-01-01T00:00"
            scheduleError={null}
            onStartAtChange={vi.fn()}
            timezone="Europe/Athens"
            timezoneOptions={['Europe/Athens']}
            timezoneError={null}
            onTimezoneChange={vi.fn()}
            locationName="Hall"
            onLocationNameChange={vi.fn()}
            locationAddress="Main 1"
            onLocationAddressChange={vi.fn()}
            locationNote={<p>reception note</p>}
            mapsUrl=""
            onMapsUrlChange={vi.fn()}
            {...props}
        />,
    );
}

describe('EventScheduleVenueFields', () => {
    afterEach(cleanup);

    it('asks for the date, its time zone and the place', () => {
        renderFields();
        expect(screen.getAllByRole('textbox')).toHaveLength(4);
        expect(screen.getByText('time zone')).toBeInTheDocument();
        expect(screen.getByText('reception note')).toBeInTheDocument();
    });

    it('asks for the date and its time zone only when the plan needs no place', () => {
        renderFields({ asksVenue: false });
        expect(screen.getAllByRole('textbox')).toEqual([screen.getByLabelText('date')]);
        expect(screen.getByText('time zone')).toBeInTheDocument();
        expect(screen.queryByText('reception note')).toBeNull();
    });
});
```

- [ ] **Step 2: Run it, see it fail**

`npx vitest run components/event/create/EventScheduleVenueFields.test.tsx`
Expected: the second test finds four text boxes instead of one.

- [ ] **Step 3: Write the code**

`components/event/create/EventScheduleVenueFields.tsx:13-15`. Old, then new:

```tsx
// The date, time zone and place of an event, in the create wizard and wherever else an event gets them later.
export function EventScheduleVenueFields({
    eventType,
```

```tsx
// The date, time zone and place of an event, in the create wizard and wherever else an event gets them later.
export function EventScheduleVenueFields({
    asksVenue = true,
    eventType,
```

Lines 37-38. Old, then new:

```tsx
}: {
    eventType: EventTypeConvention;
```

```tsx
}: {
    // An event sold as an invitation needs a date and no place (requirements.needsVenue).
    asksVenue?: boolean;
    eventType: EventTypeConvention;
```

Lines 95-131, put inside `asksVenue && (...)` and otherwise unchanged. Old:

```tsx
            {/* Location */}
            <div className="grid gap-3 sm:grid-cols-2">
                <FormFieldLabel label={labels.locationName} required>
                    <input
                        type="text"
                        required
                        maxLength={limits.locationNameMaxLength}
                        value={locationName}
                        onChange={onLocationNameChange}
                        className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink transition outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-primary/30"
                    />
                    {locationNameError && <span className="text-xs text-rose-500">{locationNameError}</span>}
                </FormFieldLabel>
                <FormFieldLabel label={t('fields.locationAddress')} required>
                    <input
                        type="text"
                        required
                        maxLength={limits.locationAddressMaxLength}
                        value={locationAddress}
                        onChange={onLocationAddressChange}
                        placeholder={addressPlaceholder ?? t('placeholders.locationAddress')}
                        className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink transition outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-primary/30"
                    />
                    {locationAddressError && <span className="text-xs text-rose-500">{locationAddressError}</span>}
                </FormFieldLabel>
            </div>
            {locationNote}
            <FormFieldLabel label={t('fields.mapsUrl')} optional>
                <input
                    type="url"
                    maxLength={limits.urlMaxLength}
                    value={mapsUrl}
                    onChange={onMapsUrlChange}
                    placeholder={t('placeholders.mapsUrl')}
                    className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink transition outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-primary/30"
                />
            </FormFieldLabel>
```

New:

```tsx
            {/* Location */}
            {asksVenue && (
                <>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <FormFieldLabel label={labels.locationName} required>
                            <input
                                type="text"
                                required
                                maxLength={limits.locationNameMaxLength}
                                value={locationName}
                                onChange={onLocationNameChange}
                                className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink transition outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-primary/30"
                            />
                            {locationNameError && <span className="text-xs text-rose-500">{locationNameError}</span>}
                        </FormFieldLabel>
                        <FormFieldLabel label={t('fields.locationAddress')} required>
                            <input
                                type="text"
                                required
                                maxLength={limits.locationAddressMaxLength}
                                value={locationAddress}
                                onChange={onLocationAddressChange}
                                placeholder={addressPlaceholder ?? t('placeholders.locationAddress')}
                                className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink transition outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-primary/30"
                            />
                            {locationAddressError && <span className="text-xs text-rose-500">{locationAddressError}</span>}
                        </FormFieldLabel>
                    </div>
                    {locationNote}
                    <FormFieldLabel label={t('fields.mapsUrl')} optional>
                        <input
                            type="url"
                            maxLength={limits.urlMaxLength}
                            value={mapsUrl}
                            onChange={onMapsUrlChange}
                            placeholder={t('placeholders.mapsUrl')}
                            className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-ink transition outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-primary/30"
                        />
                    </FormFieldLabel>
                </>
            )}
```

- [ ] **Step 4: Run it, see it pass**

`npx vitest run components/event/create && npx tsc --noEmit`

- [ ] **Step 5: Commit**

```bash
git add components/event/create/EventScheduleVenueFields.tsx components/event/create/EventScheduleVenueFields.test.tsx
git commit -m "Let the date and place fields leave out the place

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F6: The create flow asks for a date and a place separately

Needs F5. **F6 and F7 are two commits that must reach staging in the same pull request:** F6 makes the date required, F7
draws its field in the wizard. Between them an invitation plan can't be finished there.

`asksDetails` becomes `asksDate` and `asksVenue` everywhere. After this task `grep -rn "asksDetails\|planAsksEventDetails" --include=*.ts --include=*.tsx app components hooks lib providers .storybook` finds nothing.

The old backend answers `needsSchedule: false` for an invitation plan, so until the new one is live the flow asks for the title
only, as today. A missing `needsVenue` counts as "asks for the place".

| Reader | Uses now |
|---|---|
| `lib/createEventSteps.ts` | both |
| `hooks/useCreateEventFormController.ts` | both; the length check, "Create Blocked" and the coverage line follow the date |
| `hooks/useCreateEventWizardAccountPreview.ts` | date |
| `hooks/useCreateEventWizardReview.ts` | both |
| `hooks/useWizardThemePreview.ts` | both |
| `components/event/create/EventOverviewStep.tsx`, `CreateEventBoundary.tsx` | date (whether there is a details step) |
| `components/event/create/EventDetailsStep.tsx` | venue |
| `components/event/create/wizard/details/DetailsStep.tsx` | venue |

- A length too short for the date is already refused through `scheduleError` (`validation.startTooFarAhead`), and
  "Photos kept until" follows the date too. Both only have to follow `asksDate`.
- Saved wizard drafts keep their shape (`lib/createEventWizardDraft.ts` doesn't change). One saved on a later step for an
  invitation plan without a date is sent back to the details step by the effect at lines 282-299.
- Analytics: "Create Step" doesn't change. "Create Blocked" now also fires for an invitation plan's date.

**Files:**
- Modify: `lib/planTiers.ts:140-144`, `lib/createEventSteps.ts:48-63`, `lib/api/types.ts:208, 1049-1050`
- Modify: `hooks/useCreateEventFormController.ts:66, 198-201, 230-231, 239-241, 471-472, 481-488, 511, 631, 684`
- Modify: `providers/createEvent/CreateEventFormContext.tsx:42-43`
- Modify: `hooks/useCreateEventWizardAccountPreview.ts:22-23`, `hooks/useCreateEventWizardReview.ts:28-29`, `hooks/useWizardThemePreview.ts:31, 51, 55-58, 74`
- Modify: `components/event/create/EventOverviewStep.tsx:26, 67-69, 129`, `components/event/create/EventDetailsStep.tsx:25-26, 53-54`, `components/event/create/wizard/details/DetailsStep.tsx:13-17`
- Modify: `app/(main)/events/new/CreateEventBoundary.tsx:86, 133-134`, `.storybook/wizardTheme.tsx:106`, `lib/__fixtures__/planRequirements.ts`
- Test: `lib/planTiers.test.ts`, `lib/createEventSteps.test.ts`, `hooks/useCreateEventFormController.test.tsx`, `hooks/useCreateEventFormController.wizard.test.tsx`, `hooks/useWizardThemePreview.test.tsx`, `hooks/useCreateEventWizardAccountPreview.test.ts`, `components/event/create/EventOverviewStep.test.tsx`, `components/event/create/wizard/review/ReviewStep.test.tsx`, `components/event/create/wizard/details/DetailsStep.test.tsx`

- [ ] **Step 1: Write the failing tests**

**`lib/__fixtures__/planRequirements.ts`**, whole file. It stands in for the backend, which changes with this spec:

```ts
import type { PlanRequirementsDto } from '@/lib/api/types';

// What the backend sends as a plan's requirements: only posts take guests and need a place; the invitation needs a date too.
export function planRequirementsOf(moduleKeys: readonly string[]): PlanRequirementsDto {
    const takesGuests = moduleKeys.includes('posts');
    return { takesGuests, needsSchedule: takesGuests || moduleKeys.includes('save_my_date'), needsVenue: takesGuests };
}
```

**`lib/planTiers.test.ts:11`**. Old `    planAsksEventDetails,`, new:

```ts
    planAsksDate,
    planAsksVenue,
```

Lines 18-26. Old:

```ts
describe('planAsksEventDetails', () => {
    it('reads the plan requirements, and asks until the plan is known', () => {
        expect(planAsksEventDetails({ requirements: planRequirementsOf(['gallery']) })).toBe(false);
        expect(planAsksEventDetails({ requirements: planRequirementsOf(['wishbook']) })).toBe(false);
        expect(planAsksEventDetails({ requirements: planRequirementsOf(['posts', 'gallery']) })).toBe(true);
        expect(planAsksEventDetails({ requirements: null })).toBe(true);
        expect(planAsksEventDetails(undefined)).toBe(true);
    });
});
```

New (the old cases stay, for each question; the invitation is new):

```ts
describe('planAsksDate and planAsksVenue', () => {
    const asks = (moduleKeys: string[]) => {
        const plan = { requirements: planRequirementsOf(moduleKeys) };
        return { date: planAsksDate(plan), venue: planAsksVenue(plan) };
    };

    it('ask for both with posts, the date with the invitation, and neither for photos or wishes', () => {
        expect(asks(['posts', 'gallery'])).toEqual({ date: true, venue: true });
        expect(asks(['save_my_date'])).toEqual({ date: true, venue: false });
        expect(asks(['save_my_date', 'gallery'])).toEqual({ date: true, venue: false });
        expect(asks(['gallery'])).toEqual({ date: false, venue: false });
        expect(asks(['wishbook'])).toEqual({ date: false, venue: false });
    });

    it('ask until the plan is known', () => {
        for (const plan of [{ requirements: null }, undefined]) {
            expect(planAsksDate(plan)).toBe(true);
            expect(planAsksVenue(plan)).toBe(true);
        }
    });
});
```

**`lib/createEventSteps.test.ts:74`**. Old, then new:

```ts
            expect(createEventDetailsRequest(true, details)).toEqual({
```

```ts
            expect(createEventDetailsRequest({ date: true, venue: true }, details)).toEqual({
```

Lines 84-86. Old:

```ts
        it('sends none of them for a plan that does not, even when they were typed', () => {
            expect(createEventDetailsRequest(false, details)).toEqual({});
        });
```

New:

```ts
        it('sends the date without the place for a plan that asks only for the date', () => {
            expect(createEventDetailsRequest({ date: true, venue: false }, details)).toEqual({
                startAt: new Date('2027-06-12T18:00').toISOString(),
                timezone: 'Europe/Athens',
                initialSessionTitle: 'Ceremony',
            });
        });

        it('sends none of them for a plan that does not, even when they were typed', () => {
            expect(createEventDetailsRequest({ date: false, venue: false }, details)).toEqual({});
        });
```

**`hooks/useCreateEventFormController.test.tsx`**. This file may already use other dates than the 2027-01-15 it has at 5b54e58d,
and a date helper of its own: that is handled apart from this plan, and no block below quotes that date. If there is such a helper, use it
instead of `inDays`. Lines 95-96, old then new:

```tsx
const QR = plan('QR', ['gallery']);
const START = plan('START', ['posts', 'gallery']);
```

```tsx
const QR = plan('QR', ['gallery']);
const START = plan('START', ['posts', 'gallery']);
const INVITATION = plan('INVITATION', ['save_my_date']);

// The form's datetime-local value for a moment some days from now.
function inDays(days: number): string {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
}
```

Lines 124-126. Old, then new:

```tsx
            const { result } = openWizard('step=plan&plan=QR');

            expect(result.current.asksDetails).toBe(false);
```

```tsx
            const { result } = openWizard('step=plan&plan=QR');

            expect(result.current.asksDate).toBe(false);
            expect(result.current.asksVenue).toBe(false);
```

Lines 271-273. Old, then new:

```tsx
            const { result } = openWizard('step=details&plan=START');

            expect(result.current.asksDetails).toBe(true);
```

```tsx
            const { result } = openWizard('step=details&plan=START');

            expect(result.current.asksDate).toBe(true);
            expect(result.current.asksVenue).toBe(true);
```

Lines 315-316. Old, then new:

```tsx
            act(() => result.current.onSelectPlan('QR'));
            expect(result.current.asksDetails).toBe(false);
```

```tsx
            act(() => result.current.onSelectPlan('QR'));
            expect(result.current.asksDate).toBe(false);
```

Lines 320-321. Old, then new:

```tsx
            act(() => result.current.onSelectPlan('START'));
            expect(result.current.asksDetails).toBe(true);
```

```tsx
            act(() => result.current.onSelectPlan('START'));
            expect(result.current.asksDate).toBe(true);
```

Lines 353-354, in "keeps the old form on the wall presets". The plan is an invitation, which needs a date before it can be paid for. Old, then new:

```tsx
            expect(result.current.saveMyDateThemes.uses).toBe(false);
            act(() => result.current.onTitleChange(changeEvent('Our wedding')));
```

```tsx
            expect(result.current.saveMyDateThemes.uses).toBe(false);
            act(() => {
                result.current.onTitleChange(changeEvent('Our wedding'));
                result.current.onStartAtChange(inDays(30));
            });
```

New `describe`, before `describe('a plan with Save my date (KAN-345)'` (line 349):

```tsx
    describe('a plan that asks for the date only', () => {
        beforeEach(() => {
            mocks.plans = [START, QR, INVITATION];
        });

        it('keeps the details step, complete with a title and a date', () => {
            const { result } = openWizard('step=details&plan=INVITATION');
            expect(result.current.asksDate).toBe(true);
            expect(result.current.asksVenue).toBe(false);
            expect(result.current.steps).toEqual(['type', 'plan', 'details', 'overview']);

            act(() => result.current.onTitleChange(changeEvent('Our wedding')));
            expect(result.current.canSubmitDetails).toBe(false);

            act(() => result.current.onStartAtChange(inDays(30)));
            expect(result.current.canSubmitDetails).toBe(true);
        });

        it('sends back from the overview until there is a date', () => {
            openWizard('step=overview&plan=INVITATION');
            expect(mocks.replace).toHaveBeenCalledWith(expect.stringContaining('step=details'));
        });

        it('refuses a date the length does not cover', () => {
            const { result } = openWizard('step=details&plan=INVITATION');
            act(() => {
                result.current.onTitleChange(changeEvent('Our wedding'));
                result.current.onStartAtChange(inDays(200));
            });
            expect(result.current.scheduleError).toBe('validation.startTooFarAhead');
            expect(result.current.canSubmitDetails).toBe(false);
        });

        it('creates the event with its date, leaving out a place typed for another plan', async () => {
            const startAt = inDays(30);
            const { result } = openWizard('step=overview&plan=INVITATION');
            act(() => {
                result.current.onTitleChange(changeEvent('Our wedding'));
                result.current.onStartAtChange(startAt);
                result.current.onLocationNameChange(changeEvent('Church'));
                result.current.onLocationAddressChange(changeEvent('Main St 1'));
            });
            await act(async () => result.current.handleSubmit(submitEvent()));

            const input = mocks.create.mock.calls[0][0];
            expect(input).toMatchObject({ planTierCode: 'INVITATION', startAt: new Date(startAt).toISOString(), timezone: expect.any(String) });
            expect(input).not.toHaveProperty('locationName');
            expect(input).not.toHaveProperty('locationAddress');
            expect(input).not.toHaveProperty('mapsUrl');
            expect(mocks.navigateToCheckout).toHaveBeenCalledWith('e1', expect.anything());
        });
    });

```

**`hooks/useCreateEventFormController.wizard.test.tsx`**. The six tests that open a saved invitation run on the review need a
saved date, or the wizard sends them back to the details. After line 124 add:

```tsx

// A saved date a month from now, as the datetime-local field keeps it.
const IN_A_MONTH = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
```

Lines 281-285. Old, then new:

```tsx
    function openOverview(planCode: string, moduleKeys: string[]) {
        plansEnabled.data = [smdPlan(planCode, moduleKeys)];
        auth.current = { isAuthenticated: true, isBootstrapping: false, user: { emailVerified: true, role: 'USER' } };
        checkout.consentSatisfied = true;
        writeCreateEventWizardDraft({ ...savedDraft, step: 'overview', eventType: 'WEDDING', planCode, title: 'Our wedding' });
```

```tsx
    function openOverview(planCode: string, moduleKeys: string[], startAt = IN_A_MONTH) {
        plansEnabled.data = [smdPlan(planCode, moduleKeys)];
        auth.current = { isAuthenticated: true, isBootstrapping: false, user: { emailVerified: true, role: 'USER' } };
        checkout.consentSatisfied = true;
        writeCreateEventWizardDraft({ ...savedDraft, step: 'overview', eventType: 'WEDDING', planCode, title: 'Our wedding', startAt });
```

Add after the test at lines 293-298:

```tsx
    // A run saved before the plan asked for a date has none.
    it('sends a saved run without a date back to the details step', () => {
        openOverview('SMD', ['save_my_date'], '');
        expect(window.location.search).toContain('step=details');
    });
```

**`hooks/useWizardThemePreview.test.tsx:27`**. Old `    asksDetails: true,`, new:

```tsx
    asksDate: true,
    asksVenue: true,
```

Lines 88-90. Old, then new:

```tsx
    it('uses the sample place when the plan asks for no date or place', async () => {
        server.get.mockResolvedValue(THEME_PUBLIC_DTO);
        const { result } = preview(THEME_PUBLIC_DTO.slug, { asksDetails: false });
```

```tsx
    it("keeps the host's date with the sample place when the plan asks for the date only", async () => {
        server.get.mockResolvedValue(THEME_PUBLIC_DTO);
        const { result } = preview(THEME_PUBLIC_DTO.slug, { asksVenue: false });
        await waitFor(() => expect(result.current.state.status).toBe('ready'));
        const { state } = result.current;
        if (state.status !== 'ready') throw new Error('not ready');
        expect(state.event.schedule.startAt).toBe(new Date('2027-06-05T18:00').toISOString());
        expect(state.event.location.name).toBe(SAMPLE_SECTIONS.locations.data.ceremony);
    });

    it('uses the sample place when the plan asks for no date or place', async () => {
        server.get.mockResolvedValue(THEME_PUBLIC_DTO);
        const { result } = preview(THEME_PUBLIC_DTO.slug, { asksDate: false, asksVenue: false });
```

**`hooks/useCreateEventWizardAccountPreview.test.ts`**. Line 12 `function preview(asksDetails: boolean) {` becomes `function preview(asksDate: boolean) {`; line 19 `        asksDetails,` becomes `        asksDate,`.

**`components/event/create/EventOverviewStep.test.tsx`**. Rename `asksDetails` to `asksDate` on lines 41, 55, 65, 83, 92 and 99. No expectation changes.

**`components/event/create/wizard/review/ReviewStep.test.tsx`**. Line 25, old then new:

```tsx
function setup({ asksDetails = true, plansLoading = false } = {}) {
```

```tsx
function setup({ asksDate = true, asksVenue = true, plansLoading = false } = {}) {
```

Line 37 `        asksDetails,` becomes:

```tsx
        asksDate,
        asksVenue,
```

Line 58 `        setup({ asksDetails: false });` becomes `        setup({ asksDate: false, asksVenue: false });`. Add after that test (line 62):

```tsx
    it('shows only the date on a plan that never asked for the place', () => {
        setup({ asksVenue: false });
        expect(screen.getByText(/2027/)).toBeInTheDocument();
        expect(screen.queryByText(/Agios Nikolaos/)).not.toBeInTheDocument();
    });
```

**`components/event/create/wizard/details/DetailsStep.test.tsx:33`**. Old `        asksDetails: true,`, new:

```tsx
        asksDate: true,
        asksVenue: true,
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run lib/planTiers.test.ts lib/createEventSteps.test.ts hooks/useCreateEventFormController.test.tsx hooks/useCreateEventFormController.wizard.test.tsx hooks/useWizardThemePreview.test.tsx hooks/useCreateEventWizardAccountPreview.test.ts components/event/create`
Expected: `planAsksDate is not a function`, `asksDate` is `undefined`, and the date-only cases fail.

- [ ] **Step 3: Write the code**

**`lib/planTiers.ts:140-144`**. Old:

```ts
// Whether creating an event on the plan asks for its date and place. A lite plan asks for the title only.
// True until the plan is known, so a full plan's steps don't flicker.
export function planAsksEventDetails(plan: Pick<PlanTierResponseDto, 'requirements'> | null | undefined): boolean {
    return plan?.requirements?.needsSchedule !== false;
}
```

New:

```ts
// Whether creating an event on the plan asks for its date: with posts or the invitation. A plan for photos or wishes
// asks for the title only. True until the plan is known, so a full plan's steps don't flicker.
export function planAsksDate(plan: Pick<PlanTierResponseDto, 'requirements'> | null | undefined): boolean {
    return plan?.requirements?.needsSchedule !== false;
}

// The same for its place, which only a plan with posts needs.
export function planAsksVenue(plan: Pick<PlanTierResponseDto, 'requirements'> | null | undefined): boolean {
    return plan?.requirements?.needsVenue !== false;
}
```

**`lib/createEventSteps.ts:48-63`**. Old:

```ts
// The date, place and first session of the event to create. A plan that doesn't ask for them sends none, whatever
// was typed before switching to it.
export function createEventDetailsRequest(
    asksDetails: boolean,
    details: { startAt: string; timezone: string; locationName: string; locationAddress: string; mapsUrl: string; initialSessionTitle?: string },
): Pick<EventRequestDto, 'startAt' | 'timezone' | 'locationName' | 'locationAddress' | 'mapsUrl' | 'initialSessionTitle'> {
    if (!asksDetails) return {};
    return {
        startAt: new Date(details.startAt).toISOString(),
        timezone: details.timezone,
        locationName: details.locationName.trim(),
        locationAddress: details.locationAddress.trim(),
        mapsUrl: details.mapsUrl.trim() || undefined,
        initialSessionTitle: details.initialSessionTitle,
    };
}
```

New:

```ts
// The date, place and first session of the event to create. What the plan doesn't ask for isn't sent, whatever was
// typed before switching to it.
export function createEventDetailsRequest(
    asks: { date: boolean; venue: boolean },
    details: { startAt: string; timezone: string; locationName: string; locationAddress: string; mapsUrl: string; initialSessionTitle?: string },
): Pick<EventRequestDto, 'startAt' | 'timezone' | 'locationName' | 'locationAddress' | 'mapsUrl' | 'initialSessionTitle'> {
    if (!asks.date) return {};
    return {
        startAt: new Date(details.startAt).toISOString(),
        timezone: details.timezone,
        ...(asks.venue
            ? {
                  locationName: details.locationName.trim(),
                  locationAddress: details.locationAddress.trim(),
                  mapsUrl: details.mapsUrl.trim() || undefined,
              }
            : {}),
        initialSessionTitle: details.initialSessionTitle,
    };
}
```

**`lib/api/types.ts:208`**. Old, then new:

```ts
// All three true when the plan includes posts, false for a lite plan.
```

```ts
// All three true when the plan includes posts. Without posts, needsSchedule is true only with the invitation; the
// other two are false.
```

Lines 1049-1050. Old, then new:

```ts
    // Optional since KAN-108: a plan with requirements.needsSchedule false sends none of startAt, endAt, timezone
    // or location. A plan that needs a schedule gets 400 3122 without startAt, and startAt needs timezone (3008).
```

```ts
    // Optional since KAN-108: a plan with requirements.needsSchedule false sends none of startAt, endAt, timezone
    // or location; one with needsVenue false sends no location. A plan that needs a schedule gets 400 3133 without
    // startAt, and startAt needs timezone (3008).
```

**`hooks/useCreateEventFormController.ts`**

Line 66. Old, then new:

```ts
import { defaultSelectedPlan, liveInitialOptions, planAsksEventDetails, resolveInitialOption } from '@/lib/planTiers';
```

```ts
import { defaultSelectedPlan, liveInitialOptions, planAsksDate, planAsksVenue, resolveInitialOption } from '@/lib/planTiers';
```

Lines 198-201. Old, then new:

```ts
    const asksDetails = planAsksEventDetails(selectedPlan);
    // The old page leaves the details step out when the plan asks for no date or place, and asks for the title on
    // the overview step. The wizard keeps the step for the title.
    const detailsStepShown = asksDetails || isWizard;
```

```ts
    const asksDate = planAsksDate(selectedPlan);
    const asksVenue = planAsksVenue(selectedPlan);
    // The old page leaves the details step out when the plan asks for no date, and asks for the title on
    // the overview step. The wizard keeps the step for the title.
    const detailsStepShown = asksDate || isWizard;
```

Lines 230-231. Old, then new:

```ts
    useFlowEvent(asksDetails && scheduleIssue ? { name: 'Create Blocked', reason: scheduleIssue } : null);
    const projectedCoverage = asksDetails && scheduleError ? null : coverageIfPaidNow;
```

```ts
    useFlowEvent(asksDate && scheduleIssue ? { name: 'Create Blocked', reason: scheduleIssue } : null);
    const projectedCoverage = asksDate && scheduleError ? null : coverageIfPaidNow;
```

Lines 239-241. Old, then new:

```ts
    // What was typed for another plan stays in the form, and counts only on a plan that asks for it.
    const hasRequiredDetails = !asksDetails || Boolean(startAt && isTimezoneValid && !scheduleError && trimmedLocationName && trimmedLocationAddress);
    const canSubmitDetails = Boolean(trimmedTitle && hasRequiredDetails && gift.isValid);
```

```ts
    // What was typed for another plan stays in the form, and counts only on a plan that asks for it.
    const hasRequiredDate = !asksDate || Boolean(startAt && isTimezoneValid && !scheduleError);
    const hasRequiredVenue = !asksVenue || Boolean(trimmedLocationName && trimmedLocationAddress);
    const canSubmitDetails = Boolean(trimmedTitle && hasRequiredDate && hasRequiredVenue && gift.isValid);
```

Line 472 `            const draftStartAt = asksDetails ? startAt : '';` becomes `            const draftStartAt = asksDate ? startAt : '';`.

Lines 481-488. Old:

```ts
                    ...createEventDetailsRequest(asksDetails, {
                        startAt,
                        timezone,
                        locationName: trimmedLocationName,
                        locationAddress: trimmedLocationAddress,
                        mapsUrl,
                        initialSessionTitle,
                    }),
```

New:

```ts
                    ...createEventDetailsRequest(
                        { date: asksDate, venue: asksVenue },
                        {
                            startAt,
                            timezone,
                            locationName: trimmedLocationName,
                            locationAddress: trimmedLocationAddress,
                            mapsUrl,
                            initialSessionTitle,
                        },
                    ),
```

Line 511 `                    if (asksDetails && Object.keys(errors).length > 0) {` becomes `                    if (asksDate && Object.keys(errors).length > 0) {`.
Line 631 (the callback's list) `            asksDetails,` becomes:

```ts
            asksDate,
            asksVenue,
```

Line 684 (the returned value) `        asksDetails,` becomes:

```ts
        asksDate,
        asksVenue,
```

**`providers/createEvent/CreateEventFormContext.tsx:42-43`**. Old, then new:

```ts
    // The plan asks for the date and place. When it doesn't, the title and gift are asked on the overview step.
    asksDetails: boolean;
```

```ts
    // The plan asks for the date. When it doesn't, the old page asks for the title and gift on the overview step.
    asksDate: boolean;
    // The plan asks for the place too: only one with posts does.
    asksVenue: boolean;
```

**`hooks/useCreateEventWizardAccountPreview.ts:22-23`**. Old, then new:

```ts
        // A lite plan asks for no date: only the plan.
        line: joinLine([form.asksDetails ? previewWhen(locale, form.startAt) : null, form.selectedPlan?.name ?? null]),
```

```ts
        // A plan that asks for no date: only the plan.
        line: joinLine([form.asksDate ? previewWhen(locale, form.startAt) : null, form.selectedPlan?.name ?? null]),
```

**`hooks/useCreateEventWizardReview.ts:28-29`**. Old, then new:

```ts
            // A lite plan asks for no date or place: any left from another plan aren't saved.
            line: form.asksDetails ? joinLine([formatEventDateParts(locale, form.startAt, null)?.date, form.locationName]) : '',
```

```ts
            // What the plan doesn't ask for isn't saved, even when it was typed for another plan.
            line: joinLine([
                form.asksDate ? formatEventDateParts(locale, form.startAt, null)?.date : null,
                form.asksVenue ? form.locationName : null,
            ]),
```

**`hooks/useWizardThemePreview.ts`**. Line 31, old then new:

```ts
    const { title, startAt, timezone, locationName, locationAddress, asksDetails, selectedEventType, selectedPlan } = useCreateEventForm();
```

```ts
    const { title, startAt, timezone, locationName, locationAddress, asksDate, asksVenue, selectedEventType, selectedPlan } = useCreateEventForm();
```

Lines 51-58. Old, then new:

```ts
            // A plan that asks for no date or place: the samples' stand in, as the draft gets none.
            const event = wizardPreviewEvent({
                eventType: selectedEventType,
                title,
                startAt: asksDetails ? startAt : '',
                timezone: asksDetails ? timezone : '',
                locationName: asksDetails ? locationName : '',
                locationAddress: asksDetails ? locationAddress : '',
```

```ts
            // A plan that asks for no date or no place: the sample's stands in, as the draft gets none.
            const event = wizardPreviewEvent({
                eventType: selectedEventType,
                title,
                startAt: asksDate ? startAt : '',
                timezone: asksDate ? timezone : '',
                locationName: asksVenue ? locationName : '',
                locationAddress: asksVenue ? locationAddress : '',
```

Line 74 `        asksDetails,` becomes:

```ts
        asksDate,
        asksVenue,
```

**`components/event/create/EventOverviewStep.tsx`**. Line 26 `        asksDetails,` becomes `        asksDate,`. Lines 67-69, old then new:

```tsx
                    <ActivationEventSummary eventTitle={asksDetails ? title : null} eventTypeName={eventTypeName} startAt={asksDetails ? startAt : null} />
                    {!asksDetails && <EventTitleField />}
                    {!asksDetails && <EventGiftFields />}
```

```tsx
                    <ActivationEventSummary eventTitle={asksDate ? title : null} eventTypeName={eventTypeName} startAt={asksDate ? startAt : null} />
                    {!asksDate && <EventTitleField />}
                    {!asksDate && <EventGiftFields />}
```

Line 129 `hasEventDate={asksDetails}` becomes `hasEventDate={asksDate}`.

**`components/event/create/EventDetailsStep.tsx`**. Lines 25-26, old then new:

```tsx
    const {
        selectedEventType,
```

```tsx
    const {
        asksVenue,
        selectedEventType,
```

Lines 53-54, old then new:

```tsx
                <EventScheduleVenueFields
                    eventType={selectedEventType}
```

```tsx
                <EventScheduleVenueFields
                    asksVenue={asksVenue}
                    eventType={selectedEventType}
```

**`components/event/create/wizard/details/DetailsStep.tsx:13-17`**. Old, then new:

```tsx
// A lite plan asks only for the title: its own step.
export function DetailsStep() {
    const { asksDetails } = useCreateEventForm();
    return asksDetails ? <FullDetailsStep /> : <LiteDetailsStep />;
}
```

```tsx
// A plan that asks for no place has its own, shorter step.
export function DetailsStep() {
    const { asksVenue } = useCreateEventForm();
    return asksVenue ? <FullDetailsStep /> : <LiteDetailsStep />;
}
```

**`app/(main)/events/new/CreateEventBoundary.tsx`**. Line 86 `        asksDetails,` becomes `        asksDate,`. Lines 133-134, old then new:

```tsx
                        {/* Not until the plan is known: a link to a plan that asks for no details moves on to the overview. */}
                        {step === 'details' && selectedPlan && asksDetails && <EventDetailsStep />}
```

```tsx
                        {/* Not until the plan is known: a link to a plan that asks for no date moves on to the overview. */}
                        {step === 'details' && selectedPlan && asksDate && <EventDetailsStep />}
```

**`.storybook/wizardTheme.tsx:106`**. Old `            asksDetails: true,`, new:

```tsx
            asksDate: true,
            asksVenue: true,
```

- [ ] **Step 4: Run them, see them pass**

Same command as step 2, then:
`npx tsc --noEmit && npx eslint lib/planTiers.ts lib/createEventSteps.ts hooks providers/createEvent components/event/create "app/(main)/events/new" .storybook/wizardTheme.tsx && npx vitest run lib hooks`
(`lib hooks` because `planRequirementsOf` is shared by 14 test files.)

- [ ] **Step 5: Commit**

```bash
git add lib/planTiers.ts lib/planTiers.test.ts lib/createEventSteps.ts lib/createEventSteps.test.ts lib/api/types.ts lib/__fixtures__/planRequirements.ts hooks/useCreateEventFormController.ts hooks/useCreateEventFormController.test.tsx hooks/useCreateEventFormController.wizard.test.tsx hooks/useWizardThemePreview.ts hooks/useWizardThemePreview.test.tsx hooks/useCreateEventWizardAccountPreview.ts hooks/useCreateEventWizardAccountPreview.test.ts hooks/useCreateEventWizardReview.ts providers/createEvent/CreateEventFormContext.tsx components/event/create/EventOverviewStep.tsx components/event/create/EventOverviewStep.test.tsx components/event/create/EventDetailsStep.tsx components/event/create/wizard/details/DetailsStep.tsx components/event/create/wizard/details/DetailsStep.test.tsx components/event/create/wizard/review/ReviewStep.test.tsx "app/(main)/events/new/CreateEventBoundary.tsx" .storybook/wizardTheme.tsx
git commit -m "Ask for a date on invitation plans, and a place only with posts

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F7: The wizard's title and date step

Needs F6. **F6 and F7 are two commits that must reach staging in the same pull request.**

The step for plans without a place shows title, date and gift with the fields the full step already uses. An invitation plan
has no plan picture (`litePlanArtKind` answers null), so its step starts at the heading.

**Files:**
- Modify: `components/event/create/wizard/details/LiteDetailsStep.tsx`
- Modify: `components/event/create/wizard/CreateEventWizard.stories.tsx:170-192`
- Test: `components/event/create/wizard/details/DetailsStep.test.tsx`

- [ ] **Step 1: Write the failing test**

`DetailsStep.test.tsx`, after the mock at lines 17-24:

```tsx
vi.mock('@/components/event/create/EventTitleField', () => ({ EventTitleField: () => <p>title field</p> }));
vi.mock('@/components/event/create/EventGiftFields', () => ({ EventGiftFields: () => <p>gift fields</p> }));
vi.mock('@/components/event/create/wizard/details/LitePlanArt', () => ({ LitePlanArt: () => <p>plan picture</p> }));
```

At the end of the file:

```tsx
describe('DetailsStep (wizard) without a place', () => {
    it('asks an invitation plan for the title and date, with the time zone as one line', () => {
        setup({ asksVenue: false, selectedPlan: { moduleKeys: ['save_my_date'] } });

        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('CreateEventPage.wizard.details.heading');
        expect(screen.getByTestId('fields')).toHaveAttribute('data-hint', 'false');
        expect(screen.getByText(/CreateEventPage.wizard.details.timeZone:Europe\/Athens/)).toBeInTheDocument();
        expect(screen.queryByText('plan picture')).not.toBeInTheDocument();
        expect(screen.queryByText('CreateEventPage.wizard.details.receptionLater')).not.toBeInTheDocument();
    });

    it('asks a photo plan for the title only', () => {
        setup({ asksDate: false, asksVenue: false, selectedPlan: { moduleKeys: ['gallery'] } });

        expect(screen.getByText('plan picture')).toBeInTheDocument();
        expect(screen.getByText('title field')).toBeInTheDocument();
        expect(screen.getByText('gift fields')).toBeInTheDocument();
        expect(screen.queryByTestId('fields')).not.toBeInTheDocument();
    });
});
```

- [ ] **Step 2: Run it, see it fail**

`npx vitest run components/event/create/wizard/details/DetailsStep.test.tsx`
Expected: the first new test can't find `fields`; the second passes (it pins today's behaviour).

- [ ] **Step 3: Write the code**

`LiteDetailsStep.tsx`, whole file:

```tsx
'use client';

import { useTranslations } from 'next-intl';

import { EventDetailsStep } from '@/components/event/create/EventDetailsStep';
import { EventGiftFields } from '@/components/event/create/EventGiftFields';
import { EventTitleField } from '@/components/event/create/EventTitleField';
import { CREATE_EVENT_WIZARD_HEADING_ID } from '@/components/event/create/wizard/createEventWizardIds';
import { DetailsTimeZone } from '@/components/event/create/wizard/details/DetailsTimeZone';
import { LitePlanArt } from '@/components/event/create/wizard/details/LitePlanArt';
import { useCreateEventWizardDetails } from '@/hooks/useCreateEventWizardDetails';
import { useLiteDetailsStep } from '@/hooks/useLiteDetailsStep';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';

// The details of a plan that asks for no place: the plan as guests meet it, then the title, the date when the plan
// needs one, and the gift option.
export function LiteDetailsStep() {
    const t = useTranslations('CreateEventPage.wizard.details');
    const { asksDate } = useCreateEventForm();
    const { art } = useLiteDetailsStep();
    const { timeZone } = useCreateEventWizardDetails();

    return (
        <div className="flex flex-col gap-5">
            {/* Plan picture */}
            {art && <LitePlanArt kind={art.kind} eventType={art.eventType} title={art.title} alt={art.alt} />}

            {/* Heading */}
            <h1 id={CREATE_EVENT_WIZARD_HEADING_ID} className="font-editorial text-[26px] leading-[1.15] tracking-[-0.02em] text-ink">
                {t('heading')}
            </h1>

            {asksDate ? (
                /* Title, date and gift */
                <EventDetailsStep showScheduleHint={false} timezoneField={<DetailsTimeZone {...timeZone} />} />
            ) : (
                <>
                    {/* Title */}
                    <div className="w-full">
                        <EventTitleField />
                    </div>

                    {/* Gift */}
                    <EventGiftFields />
                </>
            )}
        </div>
    );
}
```

`CreateEventWizard.stories.tsx:170-192`. Old:

```tsx
// Lite plans: the QR plan from the shared fixture, plus a Wishbook and a Bundle plan, none asking for a date or place.
const LITE_REQUIREMENTS = { takesGuests: false, needsSchedule: false, needsVenue: false };
const QR_PLAN = storyWizardPlans.find((plan) => plan.code === 'QR')!;
const LITE_PLANS = [
    { ...QR_PLAN, requirements: LITE_REQUIREMENTS },
    { ...QR_PLAN, id: 'plan-WISHBOOK', code: 'WISHBOOK', name: 'WISHBOOK', moduleKeys: ['wishbook'], requirements: LITE_REQUIREMENTS },
    { ...QR_PLAN, id: 'plan-BUNDLE', code: 'BUNDLE', name: 'BUNDLE', moduleKeys: ['gallery', 'wishbook'], requirements: LITE_REQUIREMENTS },
] as PlanTierResponseDto[];

// A lite plan's details step.
function liteDetails(plan: 'QR' | 'WISHBOOK' | 'BUNDLE'): Story {
    return {
        parameters: nav({ step: 'details', type: 'wedding', plan }),
        beforeEach({ msw }) {
            msw.use(http.get(PLANS_URL, () => HttpResponse.json([...storyWizardPlans.filter((entry) => entry.code !== 'QR'), ...LITE_PLANS])));
            return seed('details', 'WEDDING', plan)();
        },
    };
}

export const LiteQr = liteDetails('QR');
export const LiteWishbook = liteDetails('WISHBOOK');
export const LiteBundle = liteDetails('BUNDLE');
```

New:

```tsx
// Lite plans: the QR plan from the shared fixture, plus a Wishbook and a Bundle plan, none asking for a date or place, and
// an invitation plan, which asks for its date. That one has START's lengths, so they cover the saved date.
const LITE_REQUIREMENTS = { takesGuests: false, needsSchedule: false, needsVenue: false };
const QR_PLAN = storyWizardPlans.find((plan) => plan.code === 'QR')!;
const START_PLAN = storyWizardPlans.find((plan) => plan.code === 'START')!;
const LITE_PLANS = [
    { ...QR_PLAN, requirements: LITE_REQUIREMENTS },
    { ...QR_PLAN, id: 'plan-WISHBOOK', code: 'WISHBOOK', name: 'WISHBOOK', moduleKeys: ['wishbook'], requirements: LITE_REQUIREMENTS },
    { ...QR_PLAN, id: 'plan-BUNDLE', code: 'BUNDLE', name: 'BUNDLE', moduleKeys: ['gallery', 'wishbook'], requirements: LITE_REQUIREMENTS },
    {
        ...START_PLAN,
        id: 'plan-INVITATION',
        code: 'INVITATION',
        name: 'INVITATION',
        moduleKeys: ['save_my_date', 'schedule', 'rsvp'],
        requirements: { ...LITE_REQUIREMENTS, needsSchedule: true },
    },
] as PlanTierResponseDto[];

// A lite plan's details step.
function liteDetails(plan: 'QR' | 'WISHBOOK' | 'BUNDLE' | 'INVITATION'): Story {
    return {
        parameters: nav({ step: 'details', type: 'wedding', plan }),
        beforeEach({ msw }) {
            msw.use(
                http.get(PLANS_URL, () => HttpResponse.json([...storyWizardPlans.filter((entry) => entry.code !== 'QR'), ...LITE_PLANS])),
                // The invitation plan reads the theme cards for its next step.
                http.get('*/api/invitation-themes', () => HttpResponse.json([])),
            );
            return seed('details', 'WEDDING', plan)();
        },
    };
}

export const LiteQr = liteDetails('QR');
export const LiteWishbook = liteDetails('WISHBOOK');
export const LiteBundle = liteDetails('BUNDLE');
export const LiteInvitation = liteDetails('INVITATION');
```

- [ ] **Step 4: Run it, see it pass**

`npx vitest run components/event/create && npx tsc --noEmit && npx eslint components/event/create`
Then open `LiteInvitation` in Storybook (`npm run storybook`) at 375 and 1280 px: title, "Ceremony date", the time zone line
and the gift switch, no place. `LiteQr` must look as before.

- [ ] **Step 5: Commit**

```bash
git add components/event/create/wizard/details/LiteDetailsStep.tsx components/event/create/wizard/details/DetailsStep.test.tsx components/event/create/wizard/CreateEventWizard.stories.tsx
git commit -m "Ask an invitation plan for its date in the create wizard

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F8: An unpaid event's date before Pay

Needs F5. The Overview already holds Pay back while a draft that is offered a date has none
(`asksStartDate={offersDateAndPlace(event)}`), but its popup asks for a place too. For a plan with the invitation and no
Posts the backend sends `capabilities.showsDetailsSettings: true`, which is what `offersDateAndPlace` reads. The headings
stay as they are when only the date is asked for ("Add a start date to publish", "Event date").

**Files:**
- Create: `components/manage/DraftEventDetailsModal.test.tsx`
- Modify: `lib/eventDetailsForm.ts:48-59`, `lib/api/types.ts:2326-2336`
- Modify: `hooks/useEventDetailsForm.ts:22-36, 77-79, 108-125`, `hooks/useDraftEventDetails.ts:11-21`
- Modify: `components/manage/DraftEventDetailsModal.tsx:11-24`, `components/manage/OverviewDraftPanel.tsx:53, 74-75, 116`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.tsx:19, 87`
- Test: `lib/eventDetailsForm.test.ts`, `hooks/useEventDetailsForm.test.tsx`, `hooks/useDraftEventDetails.test.tsx`, `components/manage/OverviewDraftPanel.test.tsx`, `OverviewTab.test.tsx`

- [ ] **Step 1: Write the failing tests**

`lib/eventDetailsForm.test.ts`, after the test at lines 10-18:

```ts
    it('sends the date alone when no place is asked for', () => {
        expect(eventDetailsRequest(VALUES, false)).toEqual({ startAt: new Date('2027-06-01T18:00').toISOString(), timezone: 'Europe/Athens' });
    });
```

`hooks/useEventDetailsForm.test.tsx:19`. Old, then new:

```tsx
function renderForm(options: { earliestStartAt?: string | null; coverageEndsAt?: string | null } = {}) {
```

```tsx
function renderForm(options: { earliestStartAt?: string | null; coverageEndsAt?: string | null; asksVenue?: boolean } = {}) {
```

After the test at lines 49-63:

```tsx
    it('is complete with the date alone when no place is asked for', () => {
        const form = renderForm({ asksVenue: false });
        expect(form.current.asksVenue).toBe(false);
        expect(form.current.isComplete).toBe(false);

        act(() => {
            form.current.onStartAtChange('2029-06-01T18:00');
            form.current.onTimezoneChange(change(form.current.timezoneOptions[0]));
        });
        expect(form.current.isComplete).toBe(true);
        expect(form.current.request).not.toHaveProperty('locationName');
    });
```

`hooks/useDraftEventDetails.test.tsx:28`. Old, then new:

```tsx
function renderFilled() {
```

```tsx
function renderFilled(asksVenue = true) {
```

Line 36. Old, then new:

```tsx
    const { result } = renderHook(() => useDraftEventDetails('e1', { hostingMonths: 12 }));
```

```tsx
    const { result } = renderHook(() => useDraftEventDetails('e1', { hostingMonths: 12, asksVenue }));
```

Line 79. Old, then new:

```tsx
        const { result } = renderHook(() => useDraftEventDetails('e2', { hostingMonths: 12 }));
```

```tsx
        const { result } = renderHook(() => useDraftEventDetails('e2', { hostingMonths: 12, asksVenue: true }));
```

After the test at lines 47-55:

```tsx
    it('saves only the date on an invitation, whatever place was typed', async () => {
        mocks.mutateAsync.mockResolvedValue({});
        const details = renderFilled(false);

        await act(() => details.current.handleSubmit(submit));

        expect(mocks.mutateAsync).toHaveBeenCalledWith({ startAt: new Date(soon()).toISOString(), timezone: getSupportedTimezones()[0] });
        expect(details.current.isOpen).toBe(false);
    });
```

`components/manage/DraftEventDetailsModal.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DraftEventDetailsModal } from '@/components/manage/DraftEventDetailsModal';
import type { DraftEventDetails } from '@/hooks/useDraftEventDetails';

vi.mock('next-intl', () => ({ useTranslations: (namespace: string) => (key: string) => `${namespace}.${key}` }));
vi.mock('@/components/event/create/EventScheduleVenueFields', () => ({
    EventScheduleVenueFields: ({ asksVenue }: { asksVenue: boolean }) => <p>{asksVenue ? 'date and place' : 'date only'}</p>,
}));
vi.mock('@/components/ui/modal', () => ({
    Modal: Object.assign(({ children }: { children: ReactNode }) => <div>{children}</div>, {
        Body: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    }),
}));

function renderModal(asksVenue: boolean) {
    const details = { form: { asksVenue, isComplete: false }, isOpen: true, error: null, isSaving: false } as unknown as DraftEventDetails;
    render(<DraftEventDetailsModal details={details} eventType="WEDDING" />);
}

describe('DraftEventDetailsModal', () => {
    afterEach(cleanup);

    it('asks a full draft when and where it is', () => {
        renderModal(true);
        expect(screen.getByRole('heading')).toHaveTextContent('CreateEventPage.whenAndWhere');
        expect(screen.getByText('date and place')).toBeInTheDocument();
    });

    it('asks an invitation for its date only', () => {
        renderModal(false);
        expect(screen.getByRole('heading')).toHaveTextContent('ManagePage.draft.addStartDate');
        expect(screen.getByText('date only')).toBeInTheDocument();
    });
});
```

`components/manage/OverviewDraftPanel.test.tsx`. Lines 8-9, old then new:

```tsx
    quoteEnabled: undefined as boolean | undefined,
    openDetails: vi.fn(),
```

```tsx
    quoteEnabled: undefined as boolean | undefined,
    asksVenue: undefined as boolean | undefined,
    openDetails: vi.fn(),
```

Line 40. Old, then new:

```tsx
vi.mock('@/hooks/useDraftEventDetails', () => ({ useDraftEventDetails: () => ({ open: mocks.openDetails }) }));
```

```tsx
vi.mock('@/hooks/useDraftEventDetails', () => ({
    useDraftEventDetails: (_id: string, { asksVenue }: { asksVenue: boolean }) => {
        mocks.asksVenue = asksVenue;
        return { open: mocks.openDetails };
    },
}));
```

Line 60. Old, then new:

```tsx
function renderPanel(props: { asksStartDate: boolean; startAt: string | null; sellsAddons?: boolean; canPurchase?: boolean }) {
```

```tsx
function renderPanel(props: { asksStartDate: boolean; startAt: string | null; asksVenue?: boolean; sellsAddons?: boolean; canPurchase?: boolean }) {
```

Line 79. Old, then new:

```tsx
            sellsAddons={false}
```

```tsx
            sellsAddons={false}
            asksVenue
```

After the test at lines 121-128:

```tsx
    it('holds Pay back on an invitation without a date, and asks for no place', () => {
        renderPanel({ asksStartDate: true, asksVenue: false, startAt: null });

        expect(screen.getByText('draft.addStartDate')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /draft.payAndPublish/ })).toBeNull();
        expect(mocks.asksVenue).toBe(false);
    });
```

`OverviewTab.test.tsx`. Line 29-31, old then new:

```tsx
vi.mock('@/components/manage/OverviewDraftPanel', () => ({
    OverviewDraftPanel: ({ themeSection }: { themeSection?: ReactNode }) => <div data-testid="draft-panel">{themeSection}</div>,
}));
```

```tsx
vi.mock('@/components/manage/OverviewDraftPanel', () => ({
    OverviewDraftPanel: ({ themeSection, asksStartDate, asksVenue }: { themeSection?: ReactNode; asksStartDate: boolean; asksVenue: boolean }) => (
        <div data-testid="draft-panel" data-date={String(asksStartDate)} data-venue={String(asksVenue)}>
            {themeSection}
        </div>
    ),
}));
```

Lines 42-43. Old, then new:

```tsx
function renderOverview(status: EventStatus) {
    const event = { id: 'e1', status, deletedAt: null, modules: [] } as unknown as EventDetailResponseDto;
```

```tsx
function renderOverview(status: EventStatus, capabilities?: EventCapabilitiesDto) {
    const event = { id: 'e1', status, deletedAt: null, modules: [], capabilities } as unknown as EventDetailResponseDto;
```

Line 5. Old, then new:

```tsx
import type { EventDetailResponseDto, EventScheduleDto, EventStatus } from '@/lib/api/types';
```

```tsx
import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';
import type { EventCapabilitiesDto, EventDetailResponseDto, EventScheduleDto, EventStatus } from '@/lib/api/types';
```

At the end of the `describe`:

```tsx
    it('asks a draft for the date and place its modules need', () => {
        const asks = (moduleKeys: string[]) => {
            cleanup();
            renderOverview('DRAFT', capabilitiesOf(moduleKeys.map((moduleKey) => ({ moduleKey, isEnabled: true }))));
            const { date, venue } = screen.getByTestId('draft-panel').dataset;
            return { date, venue };
        };
        expect(asks(['posts', 'gallery'])).toEqual({ date: 'true', venue: 'true' });
        expect(asks(['save_my_date'])).toEqual({ date: 'true', venue: 'false' });
        expect(asks(['gallery'])).toEqual({ date: 'false', venue: 'false' });
    });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run lib/eventDetailsForm.test.ts hooks/useEventDetailsForm.test.tsx hooks/useDraftEventDetails.test.tsx components/manage/DraftEventDetailsModal.test.tsx components/manage/OverviewDraftPanel.test.tsx "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx"`
Expected: each new test fails on the place still being asked for or sent.

- [ ] **Step 3: Write the code**

**`lib/api/types.ts:2326-2336`**. Old:

```ts
// POST /api/events/{eventId}/upgrade-checkout — host, ACTIVE only (billing-fe-guide §7d).
// The date and place an upgrade gives an event that has none (lite-events-without-date-fe-integration.md §5).
// The server fills the end when it is left out.
export interface EventDetailsRequestDto {
    startAt: string;
    endAt?: string;
    timezone: string;
    locationName: string;
    locationAddress: string;
    mapsUrl?: string;
}
```

New:

```ts
// POST /api/events/{eventId}/upgrade-checkout — host, ACTIVE only (billing-fe-guide §7d).
// The date and place an upgrade gives an event that has none (lite-events-without-date-fe-integration.md §5).
// The server fills the end when it is left out. The place only when requirements.needsVenue asks for it.
export interface EventDetailsRequestDto {
    startAt: string;
    endAt?: string;
    timezone: string;
    locationName?: string;
    locationAddress?: string;
    mapsUrl?: string;
}
```

**`lib/eventDetailsForm.ts:48-59`**. Old:

```ts
// The server fills the end when it is left out. Null until there is a start.
export function eventDetailsRequest(values: EventDetailsValues): EventDetailsRequestDto | null {
    const start = new Date(values.startAt);
    if (!values.startAt || Number.isNaN(start.getTime())) return null;
    return {
        startAt: start.toISOString(),
        timezone: values.timezone,
        locationName: values.locationName.trim(),
        locationAddress: values.locationAddress.trim(),
        mapsUrl: values.mapsUrl.trim() || undefined,
    };
}
```

New:

```ts
// The server fills the end when it is left out. Null until there is a start. Without asksVenue it is the date alone,
// whatever place was typed earlier.
export function eventDetailsRequest(values: EventDetailsValues, asksVenue = true): EventDetailsRequestDto | null {
    const start = new Date(values.startAt);
    if (!values.startAt || Number.isNaN(start.getTime())) return null;
    const date = { startAt: start.toISOString(), timezone: values.timezone };
    if (!asksVenue) return date;
    return {
        ...date,
        locationName: values.locationName.trim(),
        locationAddress: values.locationAddress.trim(),
        mapsUrl: values.mapsUrl.trim() || undefined,
    };
}
```

**`hooks/useEventDetailsForm.ts:22-36`**. Old:

```ts
/**
 * The date and place of an event that has none yet. `earliestStartAt` is the instant whose day the date can go back
 * to (a past date is allowed on an upgrade); without one, the date can't be in the past. `coverageEndsAt` is the
 * coverage the event will have; the date must leave the configured days after it. The values are remembered in the
 * tab under `storageKey`, so a reload or an abandoned checkout doesn't lose them.
 */
export function useEventDetailsForm({
    storageKey,
    earliestStartAt = null,
    coverageEndsAt,
}: {
    storageKey: string;
    earliestStartAt?: string | null;
    coverageEndsAt: string | null | undefined;
}) {
```

New:

```ts
/**
 * The date and place of an event that has none yet. `earliestStartAt` is the instant whose day the date can go back
 * to (a past date is allowed on an upgrade); without one, the date can't be in the past. `coverageEndsAt` is the
 * coverage the event will have; the date must leave the configured days after it. Without `asksVenue` only the date is
 * asked for and sent. The values are remembered in the tab under `storageKey`, so a reload or an abandoned checkout
 * doesn't lose them.
 */
export function useEventDetailsForm({
    storageKey,
    earliestStartAt = null,
    coverageEndsAt,
    asksVenue = true,
}: {
    storageKey: string;
    earliestStartAt?: string | null;
    coverageEndsAt: string | null | undefined;
    asksVenue?: boolean;
}) {
```

Lines 77-79. Old, then new:

```ts
    const isComplete = Boolean(
        values.startAt && isTimezoneValid && !scheduleError && !timezoneError && values.locationName.trim() && values.locationAddress.trim(),
    );
```

```ts
    const hasVenue = !asksVenue || Boolean(values.locationName.trim() && values.locationAddress.trim());
    const isComplete = Boolean(values.startAt && isTimezoneValid && !scheduleError && !timezoneError && hasVenue);
```

Lines 108-109. Old, then new:

```ts
    return {
        ...values,
```

```ts
    return {
        ...values,
        asksVenue,
```

Line 123 `        request: eventDetailsRequest(values),` becomes `        request: eventDetailsRequest(values, asksVenue),`.

**`hooks/useDraftEventDetails.ts:11-21`**. Old:

```ts
/**
 * The date and place of a draft on a plan that needs them and has none. They are saved on the draft before paying:
 * a draft's checkout request carries no details.
 */
export function useDraftEventDetails(eventId: string, { hostingMonths }: { hostingMonths: number | undefined }) {
    const toErrorMessage = useApiErrorMessage();
    const updateEvent = useUpdateEvent(eventId);
    const form = useEventDetailsForm({
        storageKey: eventDetailsStorageKey(eventId),
        coverageEndsAt: projectCoverage({ hostingMonths })?.coverageEndsAt,
    });
```

New:

```ts
/**
 * The date of a draft that needs one and has none, with its place when it takes guests. They are saved on the draft
 * before paying: a draft's checkout request carries no details.
 */
export function useDraftEventDetails(eventId: string, { hostingMonths, asksVenue }: { hostingMonths: number | undefined; asksVenue: boolean }) {
    const toErrorMessage = useApiErrorMessage();
    const updateEvent = useUpdateEvent(eventId);
    const form = useEventDetailsForm({
        storageKey: eventDetailsStorageKey(eventId),
        coverageEndsAt: projectCoverage({ hostingMonths })?.coverageEndsAt,
        asksVenue,
    });
```

**`components/manage/DraftEventDetailsModal.tsx:11-24`**. Old:

```tsx
// Gives a draft without a date its date and place, so it can be paid for.
export function DraftEventDetailsModal({ details, eventType }: { details: DraftEventDetails; eventType: EventTypeConvention }) {
    const t = useTranslations('ManagePage.draft.startDate');
    const tCreate = useTranslations('CreateEventPage');

    return (
        <Modal open={details.isOpen} onClose={details.close} closeLabel={t('cancel')}>
            <Modal.Body className="px-4 pt-12 pb-4 sm:px-5">
                <form className="flex flex-col gap-4" onSubmit={details.handleSubmit}>
                    {/* Header */}
                    <h2 className="pr-8 text-base font-semibold text-ink">{tCreate('whenAndWhere')}</h2>

                    {/* Details */}
                    <EventScheduleVenueFields eventType={eventType} {...details.form} />
```

New. The date-only heading is the text of the button that opens the popup:

```tsx
// Gives a draft without a date its date, and its place when it takes guests, so it can be paid for.
export function DraftEventDetailsModal({ details, eventType }: { details: DraftEventDetails; eventType: EventTypeConvention }) {
    const t = useTranslations('ManagePage.draft.startDate');
    const tDraft = useTranslations('ManagePage.draft');
    const tCreate = useTranslations('CreateEventPage');

    return (
        <Modal open={details.isOpen} onClose={details.close} closeLabel={t('cancel')}>
            <Modal.Body className="px-4 pt-12 pb-4 sm:px-5">
                <form className="flex flex-col gap-4" onSubmit={details.handleSubmit}>
                    {/* Header */}
                    <h2 className="pr-8 text-base font-semibold text-ink">
                        {details.form.asksVenue ? tCreate('whenAndWhere') : tDraft('addStartDate')}
                    </h2>

                    {/* Details */}
                    <EventScheduleVenueFields eventType={eventType} {...details.form} />
```

**`components/manage/OverviewDraftPanel.tsx`**. Line 53, old then new:

```tsx
    asksStartDate,
```

```tsx
    asksStartDate,
    asksVenue,
```

Lines 74-75, old then new:

```tsx
    // A lite draft is paid for without a date, and has none to move.
    asksStartDate: boolean;
```

```tsx
    // A draft without posts or the invitation is paid for without a date, and has none to move.
    asksStartDate: boolean;
    // Whether a missing date is asked for together with the place: only an event that takes guests needs one.
    asksVenue: boolean;
```

Line 116, old then new:

```tsx
    const eventDetails = useDraftEventDetails(eventId, { hostingMonths: currentOption?.months });
```

```tsx
    const eventDetails = useDraftEventDetails(eventId, { hostingMonths: currentOption?.months, asksVenue });
```

Line 333 `            {/* Add the date and place */}` becomes `            {/* Add the date, and the place when it is needed */}`.

**`OverviewTab.tsx`**. Line 19, old then new:

```tsx
import { offersDateAndPlace } from '@/lib/eventCapabilities';
```

```tsx
import { eventCapabilities, offersDateAndPlace } from '@/lib/eventCapabilities';
```

Line 87, old then new:

```tsx
                asksStartDate={offersDateAndPlace(event)}
```

```tsx
                asksStartDate={offersDateAndPlace(event)}
                asksVenue={eventCapabilities(event)?.takesGuests ?? true}
```

- [ ] **Step 4: Run them, see them pass**

Same command as step 2, then:
`npx tsc --noEmit && npx eslint lib/eventDetailsForm.ts hooks/useEventDetailsForm.ts hooks/useDraftEventDetails.ts components/manage "app/(main)/(app)/(event)/events/[eventId]/manage"`

- [ ] **Step 5: Commit**

```bash
git add lib/api/types.ts lib/eventDetailsForm.ts lib/eventDetailsForm.test.ts hooks/useEventDetailsForm.ts hooks/useEventDetailsForm.test.tsx hooks/useDraftEventDetails.ts hooks/useDraftEventDetails.test.tsx components/manage/DraftEventDetailsModal.tsx components/manage/DraftEventDetailsModal.test.tsx components/manage/OverviewDraftPanel.tsx components/manage/OverviewDraftPanel.test.tsx "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.tsx" "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx"
git commit -m "Ask an unpaid invitation for its date only before Pay

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F9: An upgrade to a plan with the invitation asks for the date only

Needs F8. `upgradeNeedsEventDetails` (lib/upgradeOptions.ts:24-31) already asks by `needsSchedule` and doesn't change.

**Files:**
- Modify: `hooks/useUpgradeEventDetails.ts:11-15, 30-34`, `lib/api/types.ts:2343-2345`
- Modify: `components/checkout/UpgradeEventDetailsStep.tsx:11, 25, 32`, `components/checkout/UpgradeEventDetailsSummary.tsx:11, 40-44`
- Test: `app/(main)/(app)/(event)/events/[eventId]/checkout/review/CheckoutReviewBoundary.upgradeDetails.test.tsx`

- [ ] **Step 1: Write the failing test**

`CheckoutReviewBoundary.upgradeDetails.test.tsx:49`. Old, then new:

```tsx
                { code: 'START', name: 'Start', scope: 'EVENT', sortOrder: 2, priceCurrency: 'EUR' },
```

```tsx
                { code: 'START', name: 'Start', scope: 'EVENT', sortOrder: 2, priceCurrency: 'EUR' },
                { code: 'INVITE', name: 'Invite', scope: 'EVENT', sortOrder: 3, priceCurrency: 'EUR' },
```

Line 77. Old, then new:

```tsx
                { planTierCode: 'START', planTierName: 'Start', currency: 'EUR', requirements: { needsSchedule: true }, options: [option] },
```

```tsx
                { planTierCode: 'START', planTierName: 'Start', currency: 'EUR', requirements: { needsSchedule: true }, options: [option] },
                {
                    planTierCode: 'INVITE',
                    planTierName: 'Invite',
                    currency: 'EUR',
                    requirements: { needsSchedule: true, needsVenue: false },
                    options: [option],
                },
```

After the test at lines 186-204:

```tsx
    it('asks for the date alone when the new plan needs no place, and sends only that', async () => {
        mocks.search = 'intent=upgrade&code=INVITE';
        remember();
        render(<CheckoutReviewBoundary />);

        expect(screen.getByRole('heading', { name: 'eventDate' })).toBeTruthy();
        expect(screen.getAllByRole('textbox')).toEqual([screen.getByLabelText('date')]);

        fireEvent.click(screen.getByRole('button', { name: 'continueToOverview' }));
        expect(screen.queryByText('Hall')).toBeNull();
        expect(screen.queryByText('locationName')).toBeNull();

        pay();

        await waitFor(() => expect(mocks.upgradeMutate).toHaveBeenCalledOnce());
        expect(mocks.upgradeMutate.mock.calls[0][0].details).toEqual({
            startAt: new Date('2029-06-01T18:00').toISOString(),
            timezone: getSupportedTimezones()[0],
        });
    });
```

- [ ] **Step 2: Run it, see it fail**

`npx vitest run "app/(main)/(app)/(event)/events/[eventId]/checkout/review/CheckoutReviewBoundary.upgradeDetails.test.tsx"`
Expected: no heading named `eventDate`; the step asks for the place too.

- [ ] **Step 3: Write the code**

**`hooks/useUpgradeEventDetails.ts:11-15`**. Old, then new:

```ts
/**
 * The date and place an upgrade asks for first when the new plan needs them and the event has none. They go with the
 * checkout request, and reach the event only when the payment settles. Every (re)load starts on the details step,
 * with what was typed remembered.
 */
```

```ts
/**
 * The date, and the place when the new plan needs one, that an upgrade asks for first when the event has none. They go
 * with the checkout request, and reach the event only when the payment settles. Every (re)load starts on the details
 * step, with what was typed remembered.
 */
```

Line 33. Old, then new:

```ts
        coverageEndsAt: needsDetails && event ? upgradedCoverageEndsAt(event.schedule.coverageEndsAt, duration?.monthsAdded ?? 0) : null,
```

```ts
        coverageEndsAt: needsDetails && event ? upgradedCoverageEndsAt(event.schedule.coverageEndsAt, duration?.monthsAdded ?? 0) : null,
        asksVenue: entry?.requirements.needsVenue !== false,
```

**`lib/api/types.ts:2343-2344`**. Old, then new:

```ts
    // Needed when the option's requirements.needsSchedule is true and the event has no date (400 3122 without
    // them); ignored otherwise. They reach the event only when the payment settles.
```

```ts
    // Needed when the option's requirements.needsSchedule is true and the event has no date (400 3133 without
    // them), with the place only when needsVenue is too; ignored otherwise. They reach the event only when the
    // payment settles.
```

**`components/checkout/UpgradeEventDetailsStep.tsx`**. Line 11, old then new:

```tsx
// The upgrade's first step when the new plan needs a date and place and the event has none.
```

```tsx
// The upgrade's first step when the new plan needs a date, or a date and place, and the event has none.
```

Line 25, old then new:

```tsx
    const t = useTranslations('CreateEventPage');
```

```tsx
    const t = useTranslations('CreateEventPage');
    const tEvent = useTranslations('RightContextPanel');
```

Line 32, old then new:

```tsx
            <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">{t('whenAndWhere')}</h1>
```

```tsx
            <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">{form.asksVenue ? t('whenAndWhere') : tEvent('eventDate')}</h1>
```

`RightContextPanel.eventDate` is "Event date" / "Ημερομηνία εκδήλωσης". Line 36 stays: `{...form}` carries `asksVenue`.

**`components/checkout/UpgradeEventDetailsSummary.tsx`**. Line 11, old then new:

```tsx
// The date and place on the upgrade's review, with the way back to change them.
```

```tsx
// The date, and the place when it was asked for, on the upgrade's review, with the way back to change them.
```

Lines 40-44, old then new:

```tsx
            <div>
                <dt className="text-xs font-semibold text-ink-muted">{labels.locationName}</dt>
                <dd className="mt-1 font-semibold text-ink">{form.locationName.trim()}</dd>
                <dd className="mt-0.5 text-ink-muted">{form.locationAddress.trim()}</dd>
            </div>
```

```tsx
            {form.asksVenue && (
                <div>
                    <dt className="text-xs font-semibold text-ink-muted">{labels.locationName}</dt>
                    <dd className="mt-1 font-semibold text-ink">{form.locationName.trim()}</dd>
                    <dd className="mt-0.5 text-ink-muted">{form.locationAddress.trim()}</dd>
                </div>
            )}
```

- [ ] **Step 4: Run it, see it pass**

`npx vitest run "app/(main)/(app)/(event)/events/[eventId]/checkout/review" lib/eventDetailsForm.test.ts && npx tsc --noEmit && npx eslint hooks/useUpgradeEventDetails.ts components/checkout`

- [ ] **Step 5: Commit**

```bash
git add hooks/useUpgradeEventDetails.ts lib/api/types.ts components/checkout/UpgradeEventDetailsStep.tsx components/checkout/UpgradeEventDetailsSummary.tsx "app/(main)/(app)/(event)/events/[eventId]/checkout/review/CheckoutReviewBoundary.upgradeDetails.test.tsx"
git commit -m "Ask an upgrade for the place only when the new plan needs one

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F10: Settings and help offer the date and place with the invitation

Needs F8: without it, an unpaid invitation with a gallery would be asked for a place it can't skip.

One rule change covers every reader. `offersDateAndPlace` stops looking at the event's home, so Settings
(`lib/settingsPreview.ts`), the Overview's date (`OverviewTab.tsx:87`) and the help steps (`useBeforeJourney.ts:49`,
`useJourneyStepsLeft.ts:11`) follow. The event still opens on its photos or wishes. `hasLitePageHome` then has no reader, so
it goes with its test. `isLiteEventRouteAllowed` already lets such an event's host open the feed, the place and the
schedule; a test pins it.

**Files:**
- Modify: `lib/eventCapabilities.ts:34-46`, `lib/settingsPreview.ts:4, 13, 23-27`
- Modify: `components/manage/settings/SettingsTab.stories.tsx:6, 43, 98-102`
- Test: `lib/eventCapabilities.test.ts:7, 129-137, 145-148, 217-230`, `lib/settingsPreview.test.ts:27-30, 63-66`, `app/(main)/(app)/(event)/events/[eventId]/manage/SettingsTab.test.tsx:6, 162-168`, `OverviewTab.test.tsx` beside it (F8's test)

- [ ] **Step 1: Write the failing tests**

Three tests pin today's opposite rule. The spec (part 2, "Date and place") asks for the date and place on every event with
the invitation, so their expectation turns around.

`lib/eventCapabilities.test.ts:145-148`. Old:

```ts
    it('never offers them on a Wishbook, QR or Bundle event, even when its plan has Save my date', () => {
        expect(offersDateAndPlace({ ...PLANS.QR, suspended: false })).toBe(false);
        expect(offersDateAndPlace({ suspended: false, capabilities: { ...PLANS.WISHBOOK.capabilities, showsDetailsSettings: true } })).toBe(false);
    });
```

New:

```ts
    it('does not offer them on a Wishbook, QR or Bundle event', () => {
        expect(offersDateAndPlace({ ...PLANS.QR, suspended: false })).toBe(false);
        expect(offersDateAndPlace({ ...PLANS.WISHBOOK, suspended: false })).toBe(false);
        expect(offersDateAndPlace({ ...PLANS.BUNDLE, suspended: false })).toBe(false);
    });

    it('offers them on a Wishbook, QR or Bundle event that also has Save my date', () => {
        expect(offersDateAndPlace({ suspended: false, capabilities: { ...PLANS.WISHBOOK.capabilities, showsDetailsSettings: true } })).toBe(true);
    });
```

`lib/eventCapabilities.test.ts`, after the test at lines 217-230. It passes already:

```ts
    it('allows the invitation beside the photo gallery an event opens on', () => {
        const event = { ...event_('QR'), modules: [module_('gallery'), module_('save_my_date')] };
        for (const path of ['/events/e1/feed', '/events/e1/location', '/events/e1/tools/schedule', '/events/e1/tools/gallery']) {
            expect(isLiteEventRouteAllowed(path, event), path).toBe(true);
        }
    });
```

`lib/settingsPreview.test.ts:27-30`. Old:

```ts
    it('leaves them out on a Wishbook event whose plan also has Save my date', () => {
        const capabilities = { ...LITE, home: 'WISHBOOK' as const, showsDetailsSettings: true };
        expect(getSettingsParts(storyEvent({ capabilities }))).toEqual(['cover', 'title', 'description']);
    });
```

New:

```ts
    it('shows them on a Wishbook event that also has Save my date', () => {
        const capabilities = { ...LITE, home: 'WISHBOOK' as const, showsDetailsSettings: true };
        expect(getSettingsParts(storyEvent({ capabilities }))).toEqual(['cover', 'title', 'date', 'location', 'description']);
    });
```

`lib/settingsPreview.test.ts:63-66`. Old:

```ts
    it('hides on a Wishbook event whose plan also has Save my date', () => {
        const capabilities = { ...LITE, home: 'WISHBOOK' as const, showsDetailsSettings: true };
        expect(showsVenuePart(storyEvent({ capabilities, modules: storyModules(['wishbook', 'save_my_date']) }))).toBe(false);
    });
```

New:

```ts
    it('shows on a Wishbook event that also has Save my date', () => {
        const capabilities = { ...LITE, home: 'WISHBOOK' as const, showsDetailsSettings: true };
        expect(showsVenuePart(storyEvent({ capabilities, modules: storyModules(['wishbook', 'save_my_date']) }))).toBe(true);
    });
```

`SettingsTab.test.tsx:6`. Old, then new:

```tsx
import { storyEvent, storySession } from '@/.storybook/fixtures';
```

```tsx
import { storyEvent, storyModules, storySession } from '@/.storybook/fixtures';
```

After the test at lines 162-168:

```tsx
    it('offers the date, the place and the venue on an invitation with a photo gallery', () => {
        const event = weddingEvent({
            capabilities: { ...LITE, showsDetailsSettings: true, showsShareLinks: true },
            modules: storyModules(['gallery', 'save_my_date']),
        });
        renderTab(<SettingsTab event={event} canWrite />);

        expect(screen.getByRole('button', { name: editNamed(labels.startAt) })).toBeTruthy();
        expect(screen.getByRole('button', { name: editNamed(labels.locationName) })).toBeTruthy();
        expect(screen.getByRole('button', { name: venue.venueAdd })).toBeTruthy();
    });
```

`OverviewTab.test.tsx`, in F8's test 'asks a draft for the date and place its modules need'. Old, then new:

```tsx
        expect(asks(['save_my_date'])).toEqual({ date: 'true', venue: 'false' });
```

```tsx
        expect(asks(['save_my_date'])).toEqual({ date: 'true', venue: 'false' });
        expect(asks(['save_my_date', 'gallery'])).toEqual({ date: 'true', venue: 'false' });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run lib/eventCapabilities.test.ts lib/settingsPreview.test.ts "app/(main)/(app)/(event)/events/[eventId]/manage/SettingsTab.test.tsx" "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx"`
Expected: five failures: `false` where `true` is expected, a missing date part, a missing button, and a draft not asked for its date.

- [ ] **Step 3: Write the code**

`lib/eventCapabilities.ts:34-46`. Old:

```ts
// A Wishbook, QR or Bundle event: lite, and it opens on its wishbook or photo gallery page.
export function hasLitePageHome(event: Pick<CapabilitiesInput, 'capabilities' | 'suspended'>): boolean {
    const capabilities = eventCapabilities(event);
    return capabilities?.kind === 'LITE' && capabilities.home !== 'MANAGE';
}

// Whether the host is offered the date and place (Settings, the Overview's date, the help steps). A Wishbook, QR
// or Bundle event never is, even when its plan also has Save my date: they stay on the event, just not offered.
// A Save my date–only event keeps them for its invitation (KAN-328).
export function offersDateAndPlace(event: Pick<CapabilitiesInput, 'capabilities' | 'suspended'>): boolean {
    if (hasLitePageHome(event)) return false;
    return eventCapabilities(event)?.showsDetailsSettings ?? true;
}
```

New:

```ts
// Whether the host is offered the date and place (Settings, the Overview's date, the help steps): on every event with
// the feed or the invitation, which shows them (KAN-328), whatever page the event opens on.
export function offersDateAndPlace(event: Pick<CapabilitiesInput, 'capabilities' | 'suspended'>): boolean {
    return eventCapabilities(event)?.showsDetailsSettings ?? true;
}
```

`lib/settingsPreview.ts:4`. Old, then new:

```ts
import { eventCapabilities, hasLitePageHome, offersDateAndPlace } from '@/lib/eventCapabilities';
```

```ts
import { eventCapabilities, offersDateAndPlace } from '@/lib/eventCapabilities';
```

Line 13. Old, then new:

```ts
// A Wishbook, QR or Bundle event is offered no date or place; a Save my date–only event is, for its invitation.
```

```ts
// An event without the feed or the invitation is offered no date or place.
```

Lines 23-27. Old, then new:

```ts
// Weddings and baptisms have a venue (the secondary session). It can be added only while the
// plan has the schedule, as the Schedule tool asks, or Save my date, whose invitation shows it (KAN-328). Never on a
// Wishbook, QR or Bundle event, even when its plan also has Save my date.
export function showsVenuePart(event: Pick<EventDetailResponseDto, 'eventType' | 'modules'> & PartsInput): boolean {
    if (hasLitePageHome(event)) return false;
```

```ts
// Weddings and baptisms have a venue (the secondary session). It can be added only while the
// plan has the schedule, as the Schedule tool asks, or Save my date, whose invitation shows it (KAN-328).
export function showsVenuePart(event: Pick<EventDetailResponseDto, 'eventType' | 'modules'> & PartsInput): boolean {
```

`lib/eventCapabilities.test.ts:7`. Delete this line:

```ts
    hasLitePageHome,
```

`lib/eventCapabilities.test.ts:129-137`. Delete, with the blank line after it:

```ts
describe('hasLitePageHome', () => {
    it('is true for the Wishbook, QR and Bundle plans only', () => {
        expect(hasLitePageHome({ ...PLANS.QR, suspended: false })).toBe(true);
        expect(hasLitePageHome({ ...PLANS.WISHBOOK, suspended: false })).toBe(true);
        expect(hasLitePageHome({ ...PLANS.BUNDLE, suspended: false })).toBe(true);
        expect(hasLitePageHome({ ...PLANS.START, suspended: false })).toBe(false);
        expect(hasLitePageHome({ ...PLANS.INVITATION, suspended: false })).toBe(false);
    });
});

```

`components/manage/settings/SettingsTab.stories.tsx:6`. Old, then new:

```tsx
import { storyEvent, storyHostMember, storyMedia, storySession } from '@/.storybook/fixtures';
```

```tsx
import { storyEvent, storyHostMember, storyMedia, storyModules, storySession } from '@/.storybook/fixtures';
```

After line 43:

```tsx
const invitationWithGallery = storyEvent({
    location: { name: 'Agios Nikolaos church', address: 'Agiou Nikolaou 4, Kifisia', mapsUrl: null },
    capabilities: { ...LITE, showsDetailsSettings: true, showsShareLinks: true },
    modules: storyModules(['gallery', 'save_my_date']),
    sessions: [storySession()],
});
```

After the `Lite` story (line 102):

```tsx

// An invitation sold with a photo gallery: it opens on the photos, and has a date, a place and a venue like a full event.
export const InvitationWithGallery: Story = {
    args: { event: invitationWithGallery },
    parameters: { app: { member: storyHostMember, event: invitationWithGallery } },
    play: async ({ canvasElement, globals }) => {
        await expect(within(canvasElement).getByRole('button', { name: copyFor(globals).HostOnboarding.steps.details.venueAdd })).toBeVisible();
    },
};
```

- [ ] **Step 4: Run them, see them pass**

Same command as step 2, then:
`npx vitest run hooks components/manage "app/(main)/(app)/(event)/events/[eventId]/manage" && npx tsc --noEmit && npx eslint lib/eventCapabilities.ts lib/eventCapabilities.test.ts lib/settingsPreview.ts components/manage/settings`
`grep -rn "hasLitePageHome" --include=*.ts --include=*.tsx app components hooks lib providers .storybook` finds nothing.

- [ ] **Step 5: Commit**

```bash
git add lib/eventCapabilities.ts lib/eventCapabilities.test.ts lib/settingsPreview.ts lib/settingsPreview.test.ts components/manage/settings/SettingsTab.stories.tsx "app/(main)/(app)/(event)/events/[eventId]/manage/SettingsTab.test.tsx" "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx"
git commit -m "Offer the date and place on every event with the invitation

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F11: Guest upload is always on without posts

With the gallery and no posts, guests upload whatever the plan or the event says. The backend decides it for the guest code
(`capabilities.guestCodeActions`); three places in the frontend read the setting themselves.

No plan on sale has a gallery without posts and guest upload off (production and staging, checked 2026-12-29), so no public
plan card changes with this task. G2 checks it again.

**Files:**
- Modify: `lib/qrLinks.ts:55-66`, `lib/landingPricing.ts:16, 173-174`, `lib/__fixtures__/eventCapabilities.ts`
- Test: `lib/qrLinks.test.ts`, `hooks/useInvitationsQrScreen.test.tsx`, `lib/landingPricing.test.ts:314, 324, 329`

- [ ] **Step 1: Write the failing tests**

`lib/qrLinks.test.ts:4`. Old, then new:

```ts
import { findAutoInviteQrLink, findGuestQrLink, isGalleryOpenToGuests, isInvitationQrLink, isMemberArchiveEnabled } from '@/lib/qrLinks';
```

```ts
import {
    findAutoInviteQrLink,
    findGuestQrLink,
    isGalleryOpenToGuests,
    isGalleryQrFeatureEnabled,
    isInvitationQrLink,
    isMemberArchiveEnabled,
} from '@/lib/qrLinks';
```

After line 19:

```ts

describe('isGalleryQrFeatureEnabled', () => {
    const posts = { moduleKey: 'posts', isEnabled: true, isAvailable: true, configuration: null } as EventModuleResponseDto;

    it('follows the setting on an event with posts, off when it is missing', () => {
        expect(isGalleryQrFeatureEnabled([posts, ...gallery(true, { qrUploadEnabled: true })])).toBe(true);
        expect(isGalleryQrFeatureEnabled([posts, ...gallery(true, { qrUploadEnabled: false })])).toBe(false);
        expect(isGalleryQrFeatureEnabled([posts, ...gallery(true, null)])).toBe(false);
    });

    it('is always on without posts, whatever the setting says', () => {
        expect(isGalleryQrFeatureEnabled(gallery(true, null))).toBe(true);
        expect(isGalleryQrFeatureEnabled([{ ...posts, isEnabled: false }, ...gallery(true, { qrUploadEnabled: false })])).toBe(true);
        // A row can be on for a module the event hasn't paid for, as the backend reads it.
        expect(isGalleryQrFeatureEnabled([{ ...posts, isIncluded: false }, ...gallery(true, { qrUploadEnabled: false })])).toBe(true);
    });

    it('is off without an open gallery', () => {
        expect(isGalleryQrFeatureEnabled(gallery(false, { qrUploadEnabled: true }))).toBe(false);
        expect(isGalleryQrFeatureEnabled(undefined)).toBe(false);
    });
});
```

`hooks/useInvitationsQrScreen.test.tsx`, after the test at lines 28-38 (the helper's gallery has no upload setting):

```tsx
    it('says guests can upload on an invitation with a gallery, whatever the setting', () => {
        mocks.event = event(['save_my_date', 'gallery']);
        expect(renderHook(() => useInvitationsQrScreen()).result.current.rows).toEqual(['upload']);

        mocks.event = event(['posts', 'gallery']);
        expect(renderHook(() => useInvitationsQrScreen()).result.current.rows).toEqual(['join']);
    });
```

`lib/landingPricing.test.ts`. Two tests use plans without posts to check the line with the setting off. That state only
exists with posts now, so their plans get posts. What they expect doesn't change.

Line 314. Old, then new:

```ts
        const plan = makePlan({ moduleKeys: ['gallery', 'co_hosts'], moduleConfigs: { gallery: {}, co_hosts: { maxCoHosts: 0 } } });
```

```ts
        const plan = makePlan({ moduleKeys: ['posts', 'gallery', 'co_hosts'], moduleConfigs: { gallery: {}, co_hosts: { maxCoHosts: 0 } } });
```

Line 324. Old, then new:

```ts
            moduleKeys: ['gallery', 'schedule'],
```

```ts
            moduleKeys: ['posts', 'gallery', 'schedule'],
```

Line 329. Old, then new:

```ts
            moduleKeys: ['gallery', 'schedule', 'rsvp'],
```

```ts
            moduleKeys: ['posts', 'gallery', 'schedule', 'rsvp'],
```

After the test at lines 313-319:

```ts
    it('says guests upload on a plan without posts, whatever its setting', () => {
        const plan = makePlan({ moduleKeys: ['gallery'], moduleConfigs: { gallery: { qrUploadEnabled: false } } });

        expect(buildLandingPlan(plan, undefined, MODULES, MEDIA, MODULE_NAME, COPY, 'en')?.features).toEqual(['Gallery · QR upload']);
    });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run lib/qrLinks.test.ts lib/landingPricing.test.ts hooks/useInvitationsQrScreen.test.tsx`
Expected: the "without posts" cases answer `false`, `[]` and `['Gallery']`.

- [ ] **Step 3: Write the code**

`lib/qrLinks.ts:55-66`. Old:

```ts
// Whether the gallery QR feature (the upload link itself, any nav entry
// pointing at it, and its dedicated page) should exist at all for this event:
// the gallery module must be available, and the plan's qrUploadEnabled config
// flag must be true (a missing key counts as off). Without both, the backend
// mints no MEDIA_UPLOAD link. See gallery-qr-link-plan-gating-fe-integration.md.
export function isGalleryQrFeatureEnabled(modules: EventModuleResponseDto[] | undefined): boolean {
    const galleryModule = modules?.find((module_) => module_.moduleKey === 'gallery');
    if (!galleryModule?.isAvailable) return false;

    const configuration = galleryModule.configuration as GalleryModuleConfiguration | null;
    return configuration?.qrUploadEnabled === true;
}
```

New:

```ts
// Whether the gallery QR feature (the upload link itself, any nav entry
// pointing at it, and its dedicated page) should exist at all for this event:
// the gallery module must be available, and the plan's qrUploadEnabled config
// flag must be true (a missing key counts as off). Without both, the backend
// mints no MEDIA_UPLOAD link. See gallery-qr-link-plan-gating-fe-integration.md.
// Without posts nobody else can add photos, so guest upload is always on there.
export function isGalleryQrFeatureEnabled(modules: EventModuleResponseDto[] | undefined): boolean {
    const galleryModule = modules?.find((module_) => module_.moduleKey === 'gallery');
    if (!galleryModule?.isAvailable) return false;
    if (!modules?.some((module_) => module_.moduleKey === 'posts' && (module_.isIncluded ?? module_.isEnabled))) return true;

    const configuration = galleryModule.configuration as GalleryModuleConfiguration | null;
    return configuration?.qrUploadEnabled === true;
}
```

`lib/landingPricing.ts:16`. Old, then new:

```ts
import { liveInitialOptions, shortestInitialOption } from '@/lib/planTiers';
```

```ts
import { isLitePlan, liveInitialOptions, shortestInitialOption } from '@/lib/planTiers';
```

Lines 173-174. Old, then new:

```ts
        case 'gallery':
            return config?.qrUploadEnabled === true ? copy.moduleWithDetail(label(), copy.qrUpload) : label();
```

```ts
        case 'gallery':
            // Without posts guest upload is always on, whatever the plan's setting says.
            return config?.qrUploadEnabled === true || isLitePlan(plan) ? copy.moduleWithDetail(label(), copy.qrUpload) : label();
```

`lib/__fixtures__/eventCapabilities.ts:3`. Old, then new:

```ts
type ModuleState = { moduleKey: string; isEnabled: boolean; isAvailable?: boolean; configuration?: Record<string, unknown> | null };
```

```ts
type ModuleState = { moduleKey: string; isEnabled: boolean; isAvailable?: boolean };
```

Lines 13-17. Old, then new:

```ts
    if (!takesGuests) {
        const qrUploads = modules.some((module_) => module_.moduleKey === 'gallery' && module_.configuration?.qrUploadEnabled === true);
        if (available('gallery') && qrUploads) actions.push('UPLOAD');
        if (available('wishbook')) actions.push('WISH');
    }
```

```ts
    if (!takesGuests) {
        if (available('gallery')) actions.push('UPLOAD');
        if (available('wishbook')) actions.push('WISH');
    }
```

- [ ] **Step 4: Run them, see them pass**

Same command as step 2, then the other test files that read the changed fixture. None of them needs an edit:

```bash
npx vitest run "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx" "app/(main)/(app)/(event)/events/[eventId]/tools/wishbook/PageClient.liteHome.test.tsx" components/event/LiteEventRouteGuard.test.tsx components/liteHome/LiteHomeLayout.test.tsx hooks/useBeforeJourney.test.tsx hooks/useGiftClaimCelebration.test.tsx hooks/useLiteHome.test.tsx hooks/useManageNav.test.tsx hooks/useOverviewFabEvent.test.tsx hooks/useRightContextPanel.test.tsx hooks/useToolsMenuItems.test.tsx lib/checkoutCelebration.test.ts lib/eventJourney.test.ts
```

Then `npx vitest run lib hooks components && npx tsc --noEmit && npx eslint lib/qrLinks.ts lib/landingPricing.ts lib/__fixtures__/eventCapabilities.ts`.

- [ ] **Step 5: Commit**

```bash
git add lib/qrLinks.ts lib/qrLinks.test.ts lib/landingPricing.ts lib/landingPricing.test.ts lib/__fixtures__/eventCapabilities.ts hooks/useInvitationsQrScreen.test.tsx
git commit -m "Count guest upload as on for every event without posts

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F12: No guests line for plans without posts

Needs F11 (same files). Such a plan has no members, so its card says only the storage: "25 GB". The wizard's plan card
(`planCardSummary`) and its review (`planRowDetail`) already do this. Left: the pricing cards, the wizard's compare sheet and
the upgrade comparison.

**Files:**
- Modify: `lib/landingPricing.ts:41, 229` and a new helper after line 52
- Modify: `components/plan/MarketingPlanCard.tsx:11, 116-118`, `components/qrWedding/QrWeddingPlanCard.tsx:7, 87-90`
- Modify: `hooks/useCreateEventPlansSheet.ts:12, 52`, `lib/createEventPlanChoice.ts:33`, `lib/planUpgradeDiff.ts:1, 17-23`
- Test: `lib/landingPricing.test.ts:17, 207, 340`, `components/plan/MarketingPlanCard.test.tsx`, `lib/planUpgradeDiff.test.ts:41-57`
- Steps 6 to 10 only, create: `components/manage/ManageScreen.test.tsx`
- Steps 6 to 10 only, modify: `hooks/useBillingPlanCard.ts:20-50`, `components/manage/billing/BillingPlanCard.tsx:9-14, 46`,
  `app/(main)/(app)/(event)/events/[eventId]/manage/BillingTab.tsx:21-28, 80`, `components/manage/ManageScreen.tsx:17, 138`
- Steps 6 to 10 only, test: `components/manage/billing/BillingPlanCard.test.tsx`, `BillingTab.test.tsx` beside `BillingTab.tsx`

- [ ] **Step 1: Write the failing tests**

The two card tests below check the guests line on a plan without posts, and so do the two comparison tests. The spec says
such a plan never shows it, so their plans get posts and keep what they expect.

`lib/landingPricing.test.ts:207`. Old, then new:

```ts
        const plan = makePlan({ moduleKeys: ['gallery'], maxMembers: 150, storageBytes: 16 * 1024 * 1024 * 1024 });
```

```ts
        const plan = makePlan({ moduleKeys: ['posts', 'gallery'], maxMembers: 150, storageBytes: 16 * 1024 * 1024 * 1024 });
```

After that test (line 219):

```ts
    it('says nothing about guests on a plan without posts, which takes none', () => {
        const card = buildLandingPlan(makePlan({ moduleKeys: ['gallery'] }), undefined, MODULES, MEDIA, MODULE_NAME, COPY, 'en');

        expect(card?.audience).toBeNull();
        expect(planLimitsLine(card!)).toBe('16 GB');
    });
```

Line 340. Old, then new:

```ts
        const plan = makePlan({ storageBytes: null, maxMembers: null });
```

```ts
        const plan = makePlan({ moduleKeys: ['posts', 'gallery'], storageBytes: null, maxMembers: null });
```

Line 17. Old, then new:

```ts
    pickedLandingDuration,
} from '@/lib/landingPricing';
```

```ts
    pickedLandingDuration,
    planLimitsLine,
} from '@/lib/landingPricing';
```

`components/plan/MarketingPlanCard.test.tsx`, after the test at lines 112-115:

```tsx
    it('shows the storage alone on a plan that takes no guests', () => {
        renderCard({ cardPlan: { ...plan, audience: null } });
        expect(screen.getByText('25 GB')).toBeInTheDocument();
    });
```

`lib/planUpgradeDiff.test.ts:42`. Old:

```ts
        const diff = buildPlanUpgradeDiff(makePlan(), makePlan({ storageBytes: 50_000, maxMembers: 500, moduleKeys: ['gallery', 'rsvp'] }));
```

New:

```ts
        const diff = buildPlanUpgradeDiff(
            makePlan({ moduleKeys: ['posts', 'gallery'] }),
            makePlan({ storageBytes: 50_000, maxMembers: 500, moduleKeys: ['posts', 'gallery', 'rsvp'] }),
        );
```

Line 53. Old:

```ts
        const diff = buildPlanUpgradeDiff(makePlan({ moduleKeys: ['gallery', 'stories'] }), makePlan({ maxMembers: null }));
```

New:

```ts
        const diff = buildPlanUpgradeDiff(
            makePlan({ moduleKeys: ['posts', 'gallery', 'stories'] }),
            makePlan({ maxMembers: null, moduleKeys: ['posts', 'gallery'] }),
        );
```

After the test at lines 52-57:

```ts
    it('says nothing about guests between plans that take none', () => {
        const diff = buildPlanUpgradeDiff(makePlan(), makePlan({ maxMembers: 500, moduleKeys: ['gallery', 'wishbook'] }));

        expect(diff.limitChanges).toEqual([]);
    });

    it('counts every guest as added when the current plan takes none', () => {
        const diff = buildPlanUpgradeDiff(makePlan(), makePlan({ moduleKeys: ['posts', 'gallery'] }));

        expect(diff.limitChanges).toEqual([{ key: 'members', current: 0, target: 100 }]);
    });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run lib/landingPricing.test.ts components/plan/MarketingPlanCard.test.tsx lib/planUpgradeDiff.test.ts`
Expected: the card's `audience` is still "Up to 150 guests", its line reads " · 25 GB", and the guest changes are wrong.

- [ ] **Step 3: Write the code**

`lib/landingPricing.ts:41`. Old, then new:

```ts
    audience: string;
```

```ts
    // Null on a plan without posts: it takes no guests.
    audience: string | null;
```

After the type (line 52):

```ts

// The card's line under its name: guests and storage, or the storage alone.
export function planLimitsLine(plan: Pick<LandingPlan, 'audience' | 'storage'>): string {
    return plan.audience ? `${plan.audience} · ${plan.storage}` : plan.storage;
}
```

Line 229. Old, then new:

```ts
        audience: plan.maxMembers === null ? copy.guestsUnlimited : copy.guestsUpTo(plan.maxMembers),
```

```ts
        audience: isLitePlan(plan) ? null : plan.maxMembers === null ? copy.guestsUnlimited : copy.guestsUpTo(plan.maxMembers),
```

`components/plan/MarketingPlanCard.tsx:11`. Old, then new:

```tsx
import { type LandingPlan, pickedLandingDuration, planCardPriceSize } from '@/lib/landingPricing';
```

```tsx
import { type LandingPlan, pickedLandingDuration, planCardPriceSize, planLimitsLine } from '@/lib/landingPricing';
```

Lines 116-118. Old, then new:

```tsx
                <p className="mt-1 text-sm text-[#151313]/65">
                    {plan.audience} · {plan.storage}
                </p>
```

```tsx
                <p className="mt-1 text-sm text-[#151313]/65">{planLimitsLine(plan)}</p>
```

`components/qrWedding/QrWeddingPlanCard.tsx:7`. Old, then new:

```tsx
import { type LandingPlan, pickedLandingDuration } from '@/lib/landingPricing';
```

```tsx
import { type LandingPlan, pickedLandingDuration, planLimitsLine } from '@/lib/landingPricing';
```

Lines 87-90. Old, then new:

```tsx
            {/* Audience */}
            <p className="mt-2.25 mb-5.25 font-[Arial,sans-serif] text-[15px] text-[#888]">
                {plan.audience} · {plan.storage}
            </p>
```

```tsx
            {/* Guests and storage */}
            <p className="mt-2.25 mb-5.25 font-[Arial,sans-serif] text-[15px] text-[#888]">{planLimitsLine(plan)}</p>
```

`hooks/useCreateEventPlansSheet.ts:12`. Old, then new:

```ts
import { pickedLandingDuration } from '@/lib/landingPricing';
```

```ts
import { pickedLandingDuration, planLimitsLine } from '@/lib/landingPricing';
```

Line 52. Old, then new:

```ts
                    summary: `${option.presentation.audience} · ${option.presentation.storage}`,
```

```ts
                    summary: planLimitsLine(option.presentation),
```

`lib/createEventPlanChoice.ts:33`. Old, then new:

```ts
export function planCardSummary(plan: Pick<PlanTierResponseDto, 'requirements'>, audience: string, storage: string): string {
```

```ts
export function planCardSummary(plan: Pick<PlanTierResponseDto, 'requirements'>, audience: string | null, storage: string): string {
```

`lib/planUpgradeDiff.ts:1`. Old, then new:

```ts
import type { PlanTierResponseDto } from '@/lib/api/types';
```

```ts
import type { PlanTierResponseDto } from '@/lib/api/types';
import { isLitePlan } from '@/lib/planTiers';
```

Lines 17-23. Old:

```ts
// What the target plan changes: storage, members and modules. Coverage isn't a
// plan fact any more; the upgrade's own duration says how many months it adds.
export function buildPlanUpgradeDiff(currentPlan: PlanTierResponseDto, targetPlan: PlanTierResponseDto): PlanUpgradeDiff {
    const limitChanges: PlanUpgradeLimitChange[] = [
        { key: 'storage', current: currentPlan.storageBytes, target: targetPlan.storageBytes },
        { key: 'members', current: currentPlan.maxMembers, target: targetPlan.maxMembers },
    ].filter((change) => change.current !== change.target) as PlanUpgradeLimitChange[];
```

New:

```ts
// A plan without posts takes no guests, whatever limit it carries.
function guestLimit(plan: PlanTierResponseDto): number | null {
    return isLitePlan(plan) ? 0 : plan.maxMembers;
}

// What the target plan changes: storage, members and modules. Coverage isn't a
// plan fact any more; the upgrade's own duration says how many months it adds.
export function buildPlanUpgradeDiff(currentPlan: PlanTierResponseDto, targetPlan: PlanTierResponseDto): PlanUpgradeDiff {
    const limitChanges: PlanUpgradeLimitChange[] = [
        { key: 'storage', current: currentPlan.storageBytes, target: targetPlan.storageBytes },
        // Nothing to say about guests when the new plan takes none.
        ...(isLitePlan(targetPlan) ? [] : [{ key: 'members', current: guestLimit(currentPlan), target: targetPlan.maxMembers }]),
    ].filter((change) => change.current !== change.target) as PlanUpgradeLimitChange[];
```

- [ ] **Step 4: Run them, see them pass**

`npx vitest run lib hooks components/plan components/landing components/qrLanding components/event/create && npx tsc --noEmit && npx eslint lib/landingPricing.ts lib/planUpgradeDiff.ts lib/createEventPlanChoice.ts hooks/useCreateEventPlansSheet.ts components/plan components/qrWedding`

Then look at each public page below at 375 and 1280 px, against a backend that sells plans without posts (staging's does).

| Page | Look at | What must be seen |
|---|---|---|
| `/`, `/el` | the cards under "Only photos or wishes?" / «Μόνο φωτογραφίες ή ευχές;» | the storage alone under each name ("16 GB"), no "Up to … guests" / «Έως … χρήστες» |
| `/`, `/el` | the main row of cards, for each event type | guests and storage as before; the storage alone only for a plan without posts, on a type that sells no other |
| `/weddings`, `/el/gamos` | both rows, as on `/` | the same |
| `/baptisms`, `/el/vaptisi` | both rows, as on `/`; production has no such page yet | the same |
| `/qr-code-for-wedding-photos`, `/el/qr-code-gamou` | the row of package cards | the storage alone on the photo plans; guests and storage on the full plan beside them |

Not public, same cards: `/events/new`, the create wizard and its compare sheet, and the Save my date editor's plan step.

Checked against `docs/seo-guidelines.md`: no route, title, description, heading, canonical, hreflang, sitemap, robots or
structured data changes, no text in `messages/*.json` changes, and the guest limit isn't in any structured data. **No SEO
blocker.** Say in the pull request that these cards lose the guests line.

- [ ] **Step 5: Commit**

```bash
git add lib/landingPricing.ts lib/landingPricing.test.ts lib/planUpgradeDiff.ts lib/planUpgradeDiff.test.ts lib/createEventPlanChoice.ts hooks/useCreateEventPlansSheet.ts components/plan/MarketingPlanCard.tsx components/plan/MarketingPlanCard.test.tsx components/qrWedding/QrWeddingPlanCard.tsx
git commit -m "Leave the guests line out for plans that take no guests

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

**Steps 6 to 10** (approved by the owner on 2026-12-29): the "Your plan" card on Billing shows the Members meter only when the
event takes guests.

- [ ] **Step 6: Write the failing tests**

`components/manage/billing/BillingPlanCard.test.tsx`, after the test at lines 37-41:

```tsx
    it('leaves members out on an event that takes no guests', () => {
        renderCard({ takesGuests: false });
        expect(screen.getByText(t.compare.storage)).toBeInTheDocument();
        expect(screen.queryByText(t.compare.members)).not.toBeInTheDocument();
    });
```

`BillingTab.test.tsx:38`. Old, then new:

```tsx
vi.mock('@/components/manage/billing/BillingPlanCard', () => ({ BillingPlanCard: () => <div>plan-summary</div> }));
```

```tsx
vi.mock('@/components/manage/billing/BillingPlanCard', () => ({
    BillingPlanCard: ({ takesGuests }: { takesGuests: boolean }) => <div data-takes-guests={takesGuests}>plan-summary</div>,
}));
```

After the test at lines 61-66:

```tsx
    it('tells the plan card whether the event takes guests, and that it does when nobody says', () => {
        const { rerender } = render(<BillingTab eventId="e-1" schedule={schedule} canPurchase takesGuests={false} />);
        expect(screen.getByText('plan-summary').dataset.takesGuests).toBe('false');

        rerender(<BillingTab eventId="e-1" schedule={schedule} canPurchase />);
        expect(screen.getByText('plan-summary').dataset.takesGuests).toBe('true');
    });
```

`components/manage/ManageScreen.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ManageScreen } from '@/components/manage/ManageScreen';
import { capabilitiesOf } from '@/lib/__fixtures__/eventCapabilities';

const mocks = vi.hoisted(() => ({ event: {} as Record<string, unknown> }));

vi.mock('@/components/routing/EventRouteGate', () => ({
    useEventRouteContext: () => ({ activeEvent: mocks.event, eventId: 'e1', isHost: true }),
}));
vi.mock('@/hooks/useManageNav', () => ({
    useManageNav: () => ({
        isDraft: false,
        isDeleted: false,
        canDelete: true,
        rsvpAvailable: false,
        giftSection: { isLoading: false, gift: null },
        visibleSections: ['billing'],
    }),
}));
vi.mock('@/hooks/useManageSectionRoute', () => ({
    useManageSectionRoute: () => ({ section: 'billing', navigateToSection: vi.fn(), cancelledCheckout: false }),
}));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: undefined }) }));
vi.mock('@/hooks/useEventInvitations', () => ({ useEventInvitations: () => ({ data: [], isLoading: false }) }));
vi.mock('@/hooks/useEventMembers', () => ({ useEventMembers: () => ({ data: [], isLoading: false }) }));
vi.mock('@/hooks/useRsvps', () => ({ useEventRsvps: () => ({ data: [], isLoading: false }) }));
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: () => ({ data: null, isLoading: false }) }));
vi.mock('@/components/manage/nav/ManageShell', () => ({ ManageShell: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('@/components/manage/DeletedEventManageScreen', () => ({ DeletedEventManageScreen: () => null }));
vi.mock('@/components/manage/ThemeSection', () => ({ ThemeSection: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/DangerZoneTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/GiftTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/MembersTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/RsvpTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/SettingsTab', () => ({ default: () => null }));
vi.mock('@/app/(main)/(app)/(event)/events/[eventId]/manage/BillingTab', () => ({
    default: ({ takesGuests }: { takesGuests?: boolean }) => <p>takes guests: {String(takesGuests)}</p>,
}));

afterEach(cleanup);

function renderWith(moduleKeys: string[] | null) {
    cleanup();
    const capabilities = moduleKeys && capabilitiesOf(moduleKeys.map((moduleKey) => ({ moduleKey, isEnabled: true })));
    mocks.event = { id: 'e1', status: 'ACTIVE', suspended: false, schedule: {}, modules: [], capabilities };
    render(<ManageScreen />);
}

describe('ManageScreen', () => {
    it('tells Billing whether the event takes guests', () => {
        renderWith(['posts', 'gallery']);
        expect(screen.getByText('takes guests: true')).toBeInTheDocument();

        renderWith(['save_my_date', 'gallery']);
        expect(screen.getByText('takes guests: false')).toBeInTheDocument();

        // Without capabilities it counts as a full event.
        renderWith(null);
        expect(screen.getByText('takes guests: true')).toBeInTheDocument();
    });
});
```

- [ ] **Step 7: Run them, see them fail**

`npx vitest run components/manage/billing/BillingPlanCard.test.tsx components/manage/ManageScreen.test.tsx "app/(main)/(app)/(event)/events/[eventId]/manage/BillingTab.test.tsx"`
Expected: three failures: Members is still there, and nobody passes `takesGuests` on.

- [ ] **Step 8: Write the code**

`hooks/useBillingPlanCard.ts:20-25`. Old:

```ts
/**
 * The Your plan card's facts: the coverage end pinned at activation, then storage and
 * members against the limits that actually gate uploads and guests. Limits come from
 * usage, not the plan, because storage packs raise the storage limit above the plan's own.
 */
export function useBillingPlanCard(schedule: EventScheduleDto, usage: EventUsageResponseDto | null) {
```

New:

```ts
/**
 * The Your plan card's facts: the coverage end pinned at activation, then storage and
 * members against the limits that actually gate uploads and guests. Limits come from
 * usage, not the plan, because storage packs raise the storage limit above the plan's own.
 * An event that takes no guests has no members line.
 */
export function useBillingPlanCard(schedule: EventScheduleDto, usage: EventUsageResponseDto | null, takesGuests: boolean) {
```

Lines 34-50. Old:

```ts
        return [
            {
                key: 'storage',
                label: t('compare.storage'),
                usedLabel: formatBytes(usage.storageBytes),
                limitLabel: usage.storageLimitBytes === null ? null : formatBytes(usage.storageLimitBytes),
                percent: usage.storagePercent,
            },
            {
                key: 'members',
                label: t('compare.members'),
                usedLabel: count(usage.memberCount),
                limitLabel: usage.memberLimit === null ? null : count(usage.memberLimit),
                percent: usage.memberPercent,
            },
        ];
    }, [locale, t, usage]);
```

New:

```ts
        const storage: BillingUsageMeterData = {
            key: 'storage',
            label: t('compare.storage'),
            usedLabel: formatBytes(usage.storageBytes),
            limitLabel: usage.storageLimitBytes === null ? null : formatBytes(usage.storageLimitBytes),
            percent: usage.storagePercent,
        };
        if (!takesGuests) return [storage];
        return [
            storage,
            {
                key: 'members',
                label: t('compare.members'),
                usedLabel: count(usage.memberCount),
                limitLabel: usage.memberLimit === null ? null : count(usage.memberLimit),
                percent: usage.memberPercent,
            },
        ];
    }, [locale, t, takesGuests, usage]);
```

`components/manage/billing/BillingPlanCard.tsx:9-14`. Old:

```tsx
 * What the host has right now: the plan, how long photos are kept, and storage and members
 * against their limits. The event's status is not repeated here: the page header shows it.
 */
export function BillingPlanCard({ data, schedule, usage }: { data: BillingData; schedule: EventScheduleDto; usage: EventUsageResponseDto | null }) {
    const t = useTranslations('EventPlanSettingsPage');
    const { keptUntil, meters } = useBillingPlanCard(schedule, usage);
```

New:

```tsx
 * What the host has right now: the plan, how long photos are kept, and storage and members
 * against their limits. The event's status is not repeated here: the page header shows it.
 */
export function BillingPlanCard({
    data,
    schedule,
    usage,
    takesGuests = true,
}: {
    data: BillingData;
    schedule: EventScheduleDto;
    usage: EventUsageResponseDto | null;
    takesGuests?: boolean;
}) {
    const t = useTranslations('EventPlanSettingsPage');
    const { keptUntil, meters } = useBillingPlanCard(schedule, usage, takesGuests);
```

Line 46. Old, then new:

```tsx
                    {/* Storage and members */}
```

```tsx
                    {/* Storage, and members when the event takes guests */}
```

`app/(main)/(app)/(event)/events/[eventId]/manage/BillingTab.tsx:21-28`. Old:

```tsx
export default function BillingTab({
    eventId,
    schedule,
    canPurchase,
    isDeleted = false,
    withdrawalOnly = false,
}: {
    eventId: string;
    schedule: EventScheduleDto;
```

New:

```tsx
export default function BillingTab({
    eventId,
    schedule,
    canPurchase,
    takesGuests = true,
    isDeleted = false,
    withdrawalOnly = false,
}: {
    eventId: string;
    schedule: EventScheduleDto;
    // False on an event without posts: its plan card shows no members.
    takesGuests?: boolean;
```

Line 80. Old, then new:

```tsx
                <BillingPlanCard data={data} schedule={schedule} usage={panel.usage} />
```

```tsx
                <BillingPlanCard data={data} schedule={schedule} usage={panel.usage} takesGuests={takesGuests} />
```

`components/manage/ManageScreen.tsx:17`. Old, then new:

```tsx
import { journeyTimeZone } from '@/lib/eventJourney';
```

```tsx
import { eventCapabilities } from '@/lib/eventCapabilities';
import { journeyTimeZone } from '@/lib/eventJourney';
```

Line 138. Old, then new:

```tsx
            {section === 'billing' && <BillingTab eventId={eventId} schedule={activeEvent.schedule} canPurchase={canDelete} />}
```

```tsx
            {section === 'billing' && (
                <BillingTab
                    eventId={eventId}
                    schedule={activeEvent.schedule}
                    canPurchase={canDelete}
                    takesGuests={eventCapabilities(activeEvent)?.takesGuests ?? true}
                />
            )}
```

The two other screens that draw `BillingTab` stay as they are: a deleted event loads no usage, and a suspended one has no
capabilities, so it counts as taking guests.

- [ ] **Step 9: Run them, see them pass**

Same command as step 7, then:
`npx tsc --noEmit && npx eslint hooks/useBillingPlanCard.ts components/manage/ManageScreen.tsx components/manage/ManageScreen.test.tsx components/manage/billing "app/(main)/(app)/(event)/events/[eventId]/manage"`

- [ ] **Step 10: Commit**

```bash
git add hooks/useBillingPlanCard.ts components/manage/billing/BillingPlanCard.tsx components/manage/billing/BillingPlanCard.test.tsx components/manage/ManageScreen.tsx components/manage/ManageScreen.test.tsx "app/(main)/(app)/(event)/events/[eventId]/manage/BillingTab.tsx" "app/(main)/(app)/(event)/events/[eventId]/manage/BillingTab.test.tsx"
git commit -m "Leave the members meter out for an event that takes no guests

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F13: The gift account on the signed-out invitation

Needs F1 (the `giftAccount` field). An invitation without posts has no way in, so its Gift account section draws nothing for a
guest today: `moduleHref` is null. With `giftAccount` in the answer it draws the same block a member sees, with one copy
button. The backend sends the account only for such an event, so with posts nothing changes.

Metadata and link previews can't show it. `app/(main)/q/[token]/feed/page.tsx:21-23` builds them from the link's lookup
(`qrShareMetadata` in `lib/shareMetadata.ts:141-144`), which never reads the public feed. The page is `noindex, nofollow`
(`lib/shareMetadata.ts:125`), `/q/` is blocked in `app/robots.ts:22`, and the prefetch is `no-store`
(`lib/publicFeed.server.ts`). Don't add the account to any of them.

**Files:**
- Create: `components/publicFeed/PublicFeedGiftBlock.tsx`, `hooks/usePublicFeedParts.test.tsx`
- Modify: `hooks/usePublicFeedView.ts:68`, `hooks/usePublicFeedParts.tsx:9-10, 18-21, 38-48`
- Modify: `components/publicFeed/PublicFeedPage.stories.tsx:34, 94`

- [ ] **Step 1: Write the failing test**

`hooks/usePublicFeedParts.test.tsx`:

```tsx
import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePublicFeedParts } from '@/hooks/usePublicFeedParts';
import { feedModuleSection } from '@/lib/feedModuleBlocks';

vi.mock('@/components/feed/layout/FeedCoverBlock', () => ({ FeedCoverBlock: () => null }));
vi.mock('@/components/feed/layout/FeedModuleBlock', () => ({ FeedModuleBlock: ({ href }: { href: string }) => <p>opens {href}</p> }));
vi.mock('@/components/feed/membersOnly/MembersOnlyLock', () => ({ MembersOnlyLock: () => null }));
vi.mock('@/components/feed/sections/FeedScheduleBlock', () => ({ FeedScheduleBlock: () => null }));
vi.mock('@/components/publicFeed/PublicFeedGiftBlock', () => ({
    PublicFeedGiftBlock: ({ account }: { account: { iban: string } }) => <p>gift {account.iban}</p>,
}));

const ACCOUNT = { iban: 'GR1601101250000000012300695', accountHolder: 'Maria', bankName: 'Bank', note: null };
const gifts = feedModuleSection('wishlist', () => 'gifts');

function drawGifts(view: { giftAccount: typeof ACCOUNT | null; href: string | null; modules?: string[] }) {
    const { modules = ['save_my_date', 'wishlist'] } = view;
    const { result } = renderHook(() =>
        usePublicFeedParts({
            event: { id: 'public-t', eventType: 'WEDDING', modules: modules.map((moduleKey) => ({ moduleKey, isAvailable: true })) },
            coverEvent: {},
            moduleHref: () => view.href,
            joinHref: view.href,
            locks: new Map(),
            lockName: () => '',
            giftAccount: view.giftAccount,
        } as never),
    );
    render(<div data-testid="block">{result.current.moduleBlock(gifts)}</div>);
    return screen.getByTestId('block');
}

describe('usePublicFeedParts', () => {
    afterEach(cleanup);

    it('shows the gift account in place where nobody can join', () => {
        expect(drawGifts({ giftAccount: ACCOUNT, href: null })).toHaveTextContent(`gift ${ACCOUNT.iban}`);
    });

    it('draws nothing without an account or a way in', () => {
        expect(drawGifts({ giftAccount: null, href: null })).toBeEmptyDOMElement();
    });

    it('keeps the block that opens after joining when there is one', () => {
        expect(drawGifts({ giftAccount: null, href: '/invite/abc' })).toHaveTextContent('opens /invite/abc');
    });

    it('draws nothing once the event loses the module', () => {
        expect(drawGifts({ giftAccount: ACCOUNT, href: null, modules: ['save_my_date'] })).toBeEmptyDOMElement();
    });
});
```

- [ ] **Step 2: Run it, see it fail**

`npx vitest run hooks/usePublicFeedParts.test.tsx`
Expected: the first test fails, as the block is empty; the other three pass (they pin today's behaviour).

- [ ] **Step 3: Write the code**

`components/publicFeed/PublicFeedGiftBlock.tsx`:

```tsx
'use client';

import { FeedGiftBlock } from '@/components/feed/modules/FeedGiftBlock';
import type { InvitationGiftAccount } from '@/hooks/useInvitationGift';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventTypeConvention } from '@/lib/api/types';

// The invitation's Gifts block for a guest with no account: the account comes with the public read.
export function PublicFeedGiftBlock({ eventType, account }: { eventType: EventTypeConvention; account: InvitationGiftAccount }) {
    const name = useModuleCopy(eventType)('wishlist').name;
    return <FeedGiftBlock name={name} account={account} />;
}
```

`hooks/usePublicFeedView.ts:68`. Old, then new:

```ts
    return { event, coverEvent, top, mode, rsvp, joinHref, moduleHref, locks, lockName };
```

```ts
    return { event, coverEvent, top, mode, rsvp, joinHref, moduleHref, locks, lockName, giftAccount: feed.giftAccount ?? null };
```

`hooks/usePublicFeedParts.tsx:9-10`. Old, then new:

```tsx
import { FeedScheduleBlock } from '@/components/feed/sections/FeedScheduleBlock';
import type { usePublicFeedView } from '@/hooks/usePublicFeedView';
```

```tsx
import { FeedScheduleBlock } from '@/components/feed/sections/FeedScheduleBlock';
import { PublicFeedGiftBlock } from '@/components/publicFeed/PublicFeedGiftBlock';
import type { usePublicFeedView } from '@/hooks/usePublicFeedView';
```

Lines 18-21. Old, then new:

```tsx
// The pieces the signed-out page hands the feed's top (KAN-246): the cover without a host's tools, module blocks
// whose Open joins first, and the locks of members-only sections. Where nobody can join, neither is drawn.
export function usePublicFeedParts(view: ReturnType<typeof usePublicFeedView>) {
    const { event, coverEvent, moduleHref, locks, lockName, joinHref } = view;
```

```tsx
// The pieces the signed-out page hands the feed's top (KAN-246): the cover without a host's tools, module blocks
// whose Open joins first, and the locks of members-only sections. Where nobody can join, neither is drawn, but the gift
// account is, in place.
export function usePublicFeedParts(view: ReturnType<typeof usePublicFeedView>) {
    const { event, coverEvent, moduleHref, locks, lockName, joinHref, giftAccount } = view;
```

Lines 38-48. Old:

```tsx
    // The schedule's timeline, or the module's name with Open.
    const moduleBlock = useCallback(
        (section: InvitationSection) => {
            const key = moduleOfBlock(section);
            if (!key || !isModuleAvailable(event.modules, key)) return null;
            if (drawsScheduleTimeline(section, event)) return <FeedScheduleBlock event={event} />;
            const href = moduleHref(key);
            return href ? <FeedModuleBlock module={key} eventType={event.eventType} href={href} available /> : null;
        },
        [event, moduleHref],
    );
```

New:

```tsx
    // The schedule's timeline, the gift account, or the module's name with Open.
    const moduleBlock = useCallback(
        (section: InvitationSection) => {
            const key = moduleOfBlock(section);
            if (!key || !isModuleAvailable(event.modules, key)) return null;
            if (drawsScheduleTimeline(section, event)) return <FeedScheduleBlock event={event} />;
            if (key === 'wishlist' && giftAccount) return <PublicFeedGiftBlock eventType={event.eventType} account={giftAccount} />;
            const href = moduleHref(key);
            return href ? <FeedModuleBlock module={key} eventType={event.eventType} href={href} available /> : null;
        },
        [event, giftAccount, moduleHref],
    );
```

`components/publicFeed/PublicFeedPage.stories.tsx:34`. Old, then new:

```tsx
const quiz = feedModuleSection('quiz_polls', () => 'quiz');
```

```tsx
const quiz = feedModuleSection('quiz_polls', () => 'quiz');
const gifts = feedModuleSection('wishlist', () => 'gifts');
```

After the `Plain` story (line 94):

```tsx

// Sold as an invitation alone: nobody joins, so the couple's gift account shows in place.
export const GiftAccount: Story = {
    args: {
        inviteToken: null,
        feed: feedOf({
            layout: layoutOf([countdown, faq, gifts]),
            modules: ['save_my_date', 'wishlist'],
            giftAccount: { iban: 'GR1601101250000000012300695', accountHolder: 'Μαρία Παπαδοπούλου', bankName: 'Εθνική Τράπεζα', note: null },
        }),
    },
};
```

- [ ] **Step 4: Run it, see it pass**

`npx vitest run hooks/usePublicFeedParts.test.tsx components/publicFeed && npx tsc --noEmit && npx eslint hooks/usePublicFeedParts.tsx hooks/usePublicFeedView.ts components/publicFeed`
Then open the `GiftAccount` story at 375 px: icon, name, bank, holder, IBAN and one copy button.

- [ ] **Step 5: Commit**

```bash
git add components/publicFeed/PublicFeedGiftBlock.tsx components/publicFeed/PublicFeedPage.stories.tsx hooks/usePublicFeedParts.tsx hooks/usePublicFeedParts.test.tsx hooks/usePublicFeedView.ts
git commit -m "Show the gift account on a signed-out invitation nobody can join

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F15: The plan's name, not its code

Approved by the owner on 2026-12-29. Runs before F14. Needs F1 (`lib/ownPlan.ts`) and F8 (`OverviewTab.tsx` and its test).

Screens without billing look the plan up in the public list by its code. For a hidden or archived plan the QR page and the
side panel then show the code ("SIGNATURE_2"), and a live event's Overview shows no plan at all. Backend task C8 adds
`planTierName` to the usage answer, and all three show it when the plan isn't in the list. Until C8 is live nothing changes: the QR
page and the side panel show the code, and the Overview shows no plan. It never shows a code.

`hooks/useMembersPage.ts:68` and `hooks/useScheduleSessionLimit.ts:17` look the plan up as well but show no name. They read
its limits, and the event's own module configuration comes before the plan's, so they need no change.

**Files:**
- Modify: `lib/api/types.ts:4257-4259`, `lib/ownPlan.ts`
- Modify: `hooks/useInvitationsQrScreen.ts:13, 63`, `components/layout/right-context-panel/HostContextSections.tsx:11, 83`
- Modify: `app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.tsx:113`, `lib/demo/mockHandlers.ts:489`
- Test: `lib/ownPlan.test.ts`, `hooks/useInvitationsQrScreen.test.tsx:7, 19`, `components/layout/right-context-panel/HostContextSections.test.tsx:12`, `OverviewTab.test.tsx:5, 24, 42-49` beside `OverviewTab.tsx`, `lib/demo/demoNetworkGuard.test.ts`

- [ ] **Step 1: Write the failing tests**

`lib/ownPlan.test.ts` (F1's file). Old, then new:

```ts
import { eventOwnPlan } from '@/lib/ownPlan';
```

```ts
import { eventOwnPlan, eventPlanName } from '@/lib/ownPlan';
```

At the end of the file:

```ts
describe('eventPlanName', () => {
    const usage = { planTier: 'STORY', planTierName: 'Story' };

    it("is the listed plan's name", () => {
        expect(eventPlanName({ name: 'Start' }, usage)).toBe('Start');
    });

    it('is the name usage sends once the plan left the public list', () => {
        expect(eventPlanName(undefined, usage)).toBe('Story');
    });

    it('is the code while the backend sends no name, and empty before usage loads', () => {
        expect(eventPlanName(undefined, { planTier: 'STORY' })).toBe('STORY');
        expect(eventPlanName(null, null)).toBe('');
    });
});
```

`hooks/useInvitationsQrScreen.test.tsx:7`. Old, then new:

```tsx
const mocks = vi.hoisted(() => ({ event: null as Record<string, unknown> | null }));
```

```tsx
const mocks = vi.hoisted(() => ({
    event: null as Record<string, unknown> | null,
    usage: { planTier: 'P', memberLimit: 50, memberCount: 1 } as Record<string, unknown>,
}));
```

Line 19. Old, then new:

```tsx
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: () => ({ data: { planTier: 'P', memberLimit: 50, memberCount: 1 }, isLoading: false }) }));
```

```tsx
vi.mock('@/hooks/useUsage', () => ({ useEventUsage: () => ({ data: mocks.usage, isLoading: false }) }));
```

At the end of the `describe`:

```tsx
    it('names a plan that left the public list, by its code while the backend sends no name', () => {
        mocks.event = event(['posts']);
        expect(renderHook(() => useInvitationsQrScreen()).result.current.currentPlanName).toBe('P');

        mocks.usage = { ...mocks.usage, planTierName: 'Story' };
        expect(renderHook(() => useInvitationsQrScreen()).result.current.currentPlanName).toBe('Story');
    });
```

`components/layout/right-context-panel/HostContextSections.test.tsx:12`. Old, then new:

```tsx
vi.mock('@/components/plan/UsagePanel', () => ({ UsagePanel: () => <p>usage</p> }));
```

```tsx
vi.mock('@/components/plan/UsagePanel', () => ({ UsagePanel: ({ planName }: { planName: string }) => <p data-plan={planName}>usage</p> }));
```

At the end of the file:

```tsx
describe('HostContextSections plan name', () => {
    it('names a plan that left the public list', () => {
        render(<HostContextSections panel={panel({ planTierName: 'Story' })} />);
        expect(screen.getByText('usage').dataset.plan).toBe('Story');
    });
});
```

`OverviewTab.test.tsx:5`, as F8 left it. Old, then new:

```tsx
import type { EventCapabilitiesDto, EventDetailResponseDto, EventScheduleDto, EventStatus } from '@/lib/api/types';
```

```tsx
import type { EventCapabilitiesDto, EventDetailResponseDto, EventScheduleDto, EventStatus, EventUsageResponseDto } from '@/lib/api/types';
```

Line 24. Old, then new:

```tsx
    OverviewJourney: ({ counts }: { counts: { memberCount: number } }) => <p data-testid="journey">{counts.memberCount}</p>,
```

```tsx
    OverviewJourney: ({ counts, planName }: { counts: { memberCount: number }; planName: string | null }) => (
        <p data-testid="journey" data-plan={planName}>
            {counts.memberCount}
        </p>
    ),
```

`renderOverview`, as F8 left it. Old, then new:

```tsx
function renderOverview(status: EventStatus, capabilities?: EventCapabilitiesDto) {
```

```tsx
function renderOverview(status: EventStatus, capabilities?: EventCapabilitiesDto, eventUsage: EventUsageResponseDto | null = null) {
```

In its JSX. Old, then new:

```tsx
            eventUsage={null}
```

```tsx
            eventUsage={eventUsage}
```

At the end of the `describe`:

```tsx
    it("names a live event's plan after it left the public list", () => {
        renderOverview('ACTIVE', undefined, { planTier: 'STORY', planTierName: 'Story', memberCount: 0 } as EventUsageResponseDto);
        expect(screen.getByTestId('journey').dataset.plan).toBe('Story');
    });

    it('names no plan, rather than its code, while the backend sends no name', () => {
        renderOverview('ACTIVE', undefined, { planTier: 'STORY', memberCount: 0 } as EventUsageResponseDto);
        expect(screen.getByTestId('journey').dataset.plan).toBeUndefined();
    });
```

`lib/demo/demoNetworkGuard.test.ts`, after the test at lines 135-166:

```ts
    it("names the event's plan in the usage answer", async () => {
        const usage = await (await send('GET', '/api/events/evt-demo/usage')).json();
        expect(usage).toMatchObject({ planTierName: 'Free' });
    });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run lib/ownPlan.test.ts hooks/useInvitationsQrScreen.test.tsx components/layout/right-context-panel/HostContextSections.test.tsx "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx" lib/demo/demoNetworkGuard.test.ts`
Expected: seven failures: `eventPlanName is not a function` three times, the code `P` and `PLUS` instead of the name, no plan name on
the Overview, and no `planTierName` in the demo. The Overview's test without a name passes already.

- [ ] **Step 3: Write the code**

`lib/api/types.ts:4257-4259`. Old, then new:

```ts
export interface EventUsageResponseDto {
    eventId: string;
    planTier: PlanTierCode;
```

```ts
export interface EventUsageResponseDto {
    eventId: string;
    planTier: PlanTierCode;
    // The plan's name, on sale or not. Missing from an older backend.
    planTierName?: string;
```

`lib/ownPlan.ts:1` (F1's file). Old, then new:

```ts
import type { EventBillingResponseDto, PlanTierResponseDto } from '@/lib/api/types';
```

```ts
import type { EventBillingResponseDto, EventUsageResponseDto, PlanTierResponseDto } from '@/lib/api/types';
```

At the end of the file:

```ts
// The name of an event's plan on screens without billing. The public list has no hidden or archived plan; usage names it
// all the same, or sends only its code (an older backend). Empty while neither is known.
export function eventPlanName(
    plan: Pick<PlanTierResponseDto, 'name'> | null | undefined,
    usage: Pick<EventUsageResponseDto, 'planTier' | 'planTierName'> | null | undefined,
): string {
    return plan?.name ?? usage?.planTierName ?? usage?.planTier ?? '';
}
```

`hooks/useInvitationsQrScreen.ts:13`. Old, then new:

```ts
import { findPlanByCode } from '@/lib/planTiers';
```

```ts
import { eventPlanName } from '@/lib/ownPlan';
import { findPlanByCode } from '@/lib/planTiers';
```

Line 63. Old, then new:

```ts
        currentPlanName: currentPlan?.name ?? eventUsage?.planTier ?? '',
```

```ts
        currentPlanName: eventPlanName(currentPlan, eventUsage),
```

`components/layout/right-context-panel/HostContextSections.tsx:11`. Old, then new:

```tsx
import { formatBytes } from '@/lib/format';
```

```tsx
import { formatBytes } from '@/lib/format';
import { eventPlanName } from '@/lib/ownPlan';
```

Line 83. Old, then new:

```tsx
                    planName={currentPlan?.name ?? eventUsage.planTier}
```

```tsx
                    planName={eventPlanName(currentPlan, eventUsage)}
```

`app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.tsx:113`. Old, then new:

```tsx
            <OverviewJourney event={event} eventUsage={eventUsage} planName={currentPlan?.name ?? null} counts={counts} />
```

```tsx
            <OverviewJourney event={event} eventUsage={eventUsage} planName={currentPlan?.name ?? eventUsage?.planTierName ?? null} counts={counts} />
```

No name still draws no plan line (`hooks/useOverviewPlanLine.ts:13`) and no plan stop (`hooks/useAfterJourney.ts:88`).

`lib/demo/mockHandlers.ts:489`. Old, then new:

```ts
        http.get(`${API_BASE_URL}/api/events/:eventId/usage`, () => HttpResponse.json(session.usage)),
```

```ts
        http.get(`${API_BASE_URL}/api/events/:eventId/usage`, () => HttpResponse.json({ ...session.usage, planTierName: session.planTierName })),
```

- [ ] **Step 4: Run them, see them pass**

Same command as step 2, then:
`npx vitest run lib/demo hooks components/layout components/manage "app/(main)/(app)/(event)/events/[eventId]/manage" && npx tsc --noEmit && npx eslint lib/ownPlan.ts lib/ownPlan.test.ts lib/demo hooks/useInvitationsQrScreen.ts hooks/useInvitationsQrScreen.test.tsx components/layout/right-context-panel "app/(main)/(app)/(event)/events/[eventId]/manage"`

- [ ] **Step 5: Commit**

```bash
git add lib/api/types.ts lib/ownPlan.ts lib/ownPlan.test.ts hooks/useInvitationsQrScreen.ts hooks/useInvitationsQrScreen.test.tsx components/layout/right-context-panel/HostContextSections.tsx components/layout/right-context-panel/HostContextSections.test.tsx "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.tsx" "app/(main)/(app)/(event)/events/[eventId]/manage/OverviewTab.test.tsx" lib/demo/mockHandlers.ts lib/demo/demoNetworkGuard.test.ts
git commit -m "Show the plan's name where a hidden plan showed its code

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task F14: The demo's billing answer, and the full checks

Runs last, after F15. Needs F1 to F13. The demo answers `GET
/api/events/{id}/billing` itself, so it gets the new field too. It never answers the public feed
(`/api/public/feed/...`), so `giftAccount` has no place in it.

**Files:**
- Modify: `lib/demo/demoSession.ts:1, 11-12, 20-28`, `lib/demo/demoBootstrap.ts:58-59`, `lib/demo/mockHandlers.ts:289`
- Test: `lib/demo/demoBootstrap.test.ts:77`, `lib/demo/demoNetworkGuard.test.ts:5, 105, 166`

- [ ] **Step 1: Write the failing tests**

`lib/demo/demoBootstrap.test.ts:77`. The session now takes the plan, not only its name. Old, then new:

```ts
        expect(mocks.createDemoSession).toHaveBeenCalledWith('WEDDING', SNAPSHOT, 'v1', 'Premium');
```

```ts
        expect(mocks.createDemoSession).toHaveBeenCalledWith('WEDDING', SNAPSHOT, 'v1', CONFIG.planTiers[0]);
```

`lib/demo/demoNetworkGuard.test.ts:5`. Old, then new:

```ts
import type { PlaylistSuggestionResponseDto, QrLinkResponseDto, QrTargetType, WishbookEntryResponseDto } from '@/lib/api/types';
```

```ts
import type { PlanTierResponseDto, PlaylistSuggestionResponseDto, QrLinkResponseDto, QrTargetType, WishbookEntryResponseDto } from '@/lib/api/types';
```

Line 105. Old, then new:

```ts
    const session = createDemoSession('WEDDING', rebaseSnapshot(snapshot), 'v1', 'Free');
```

```ts
    const session = createDemoSession('WEDDING', rebaseSnapshot(snapshot), 'v1', { code: 'FREE', name: 'Free' } as PlanTierResponseDto);
```

After the test at lines 135-166:

```ts
    it("answers billing with the event's own plan", async () => {
        const billing = await (await send('GET', '/api/events/evt-demo/billing')).json();
        expect(billing).toMatchObject({ planTierName: 'Free', plan: { code: 'FREE', name: 'Free' } });
    });
```

- [ ] **Step 2: Run them, see them fail**

`npx vitest run lib/demo`
Expected: the session is still called with `'Premium'`, and billing has no `plan`. With F15 built, its usage test fails too until step 3:
the session takes the whole plan for a name.

- [ ] **Step 3: Write the code**

`lib/demo/demoSession.ts:1`. Old, then new:

```ts
import type { DemoSnapshotDto, EventUsageResponseDto, QrCardTemplateDto, WishbookBookDto } from '@/lib/api/types';
```

```ts
import type { DemoSnapshotDto, EventUsageResponseDto, PlanTierResponseDto, QrCardTemplateDto, WishbookBookDto } from '@/lib/api/types';
```

Lines 11-12. Old, then new:

```ts
    // Display name of usage.planTier, from /api/config → planTiers[]. Falls back to the code.
    planTierName: string;
```

```ts
    // The plan of usage.planTier, from /api/config → planTiers[]. Null when the config has no such plan.
    plan: PlanTierResponseDto | null;
    // Its display name. Falls back to the code.
    planTierName: string;
```

Lines 21-28. Old, then new:

```ts
export function createDemoSession(eventTypeKey: string, snapshot: DemoSnapshotDto, contentVersion: string, planTierName: string | null): DemoSession {
    return {
        eventTypeKey,
        eventId: snapshot.event.id,
        viewerUserId: snapshot.viewerUserId,
        viewerMemberId: snapshot.viewerMemberId,
        usage: snapshot.usage,
        planTierName: planTierName ?? snapshot.usage.planTier,
```

```ts
export function createDemoSession(
    eventTypeKey: string,
    snapshot: DemoSnapshotDto,
    contentVersion: string,
    plan: PlanTierResponseDto | null,
): DemoSession {
    return {
        eventTypeKey,
        eventId: snapshot.event.id,
        viewerUserId: snapshot.viewerUserId,
        viewerMemberId: snapshot.viewerMemberId,
        usage: snapshot.usage,
        plan,
        planTierName: plan?.name ?? snapshot.usage.planTier,
```

`lib/demo/demoBootstrap.ts:58-59`. Old, then new:

```ts
    const planTierName = config?.planTiers.find((tier) => tier.code === snapshot.usage.planTier)?.name ?? null;
    const session = createDemoSession(eventTypeKey, snapshot, contentVersion, planTierName);
```

```ts
    const plan = config?.planTiers.find((tier) => tier.code === snapshot.usage.planTier) ?? null;
    const session = createDemoSession(eventTypeKey, snapshot, contentVersion, plan);
```

`lib/demo/mockHandlers.ts:288-290`. Old, then new:

```ts
            discount: null,
            storageTrimDueAt: null,
        };
```

```ts
            discount: null,
            storageTrimDueAt: null,
            plan: session.plan,
        };
```

- [ ] **Step 4: Run them, see them pass, then run every check**

```bash
npx vitest run lib/demo
npx tsc --noEmit
npx eslint .
npx vitest run
grep -rn "asksDetails\|planAsksEventDetails\|hasLitePageHome" --include=*.ts --include=*.tsx app components hooks lib providers .storybook
```

All clean; the last command finds nothing. `eslint` still prints the two warnings `staging` has today (`components/manage/ThemePicker.test.tsx`,
`components/plan/UsagePanel.tsx`).

On a busy machine slow tests can fail without a mistake here. `lib/colorInputs.test.ts`, `components/ui/MediaFileInput.test.tsx`
and `i18n/appMessages.test.ts` read the whole source tree and can pass their time limit. The editor's
`PageClient.hostFlow.test.tsx` and `PageClient.publish.test.tsx` can look for something before it is on screen; one of them
failed that way on untouched code too.
Run them alone, or the suite with `npx vitest run --testTimeout=60000 --maxWorkers=4`, before looking for a mistake.

- [ ] **Step 5: Commit**

```bash
git add lib/demo/demoSession.ts lib/demo/demoBootstrap.ts lib/demo/demoBootstrap.test.ts lib/demo/demoNetworkGuard.test.ts lib/demo/mockHandlers.ts
git commit -m "Answer the demo's billing with its own plan

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

- [ ] **Step 6: The visual check**

New stories, each captured at 375 and 1280 px in both languages: `CreateEventWizard` → `LiteInvitation` (F7),
`Manage/Settings/SettingsTab` → `InvitationWithGallery` (F10), `PublicFeed/PublicFeedPage` → `GiftAccount` (F13). New stories
turn the PR's `visual-regression` red. Send the owner the report link and wait; never tick its approve box. One more
difference is expected: the plan card's line is one piece of text after F12, so "50 GB" sits a pixel further left or right in
`SaveMyDate/Editor/Publish/PublishPlanStep` in English at 1280 px. A difference anywhere else is a mistake to fix. To look first: `npm run visual -- --base origin/staging --serve`.

---

### Left as today

- **Settings offers the venue, the help steps don't**, on an invitation without posts (`hooks/useBeforeJourney.ts:52-53`,
  `lib/eventJourney.ts:126`): an event sold as an invitation alone already works like that.
- **A live event on a hidden plan:** the side panel lists no included modules and the Overview offers no banner for the
  invitation. Both read the plan from the public list, and a co-host may not read billing. The Add-ons page sells it (F3).
- **The demo's plan is `null` when its plan is hidden.** The demo reads it from `/api/config`, which leaves hidden plans out.
- **The gift account is in the page's HTML** on a signed-out invitation without posts, as the RSVP and the place are. The spec
  shows the account to anyone with the link, and the page is `noindex`.
