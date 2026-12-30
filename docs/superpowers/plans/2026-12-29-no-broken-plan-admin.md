# No broken plan on sale, admin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The admin sees why a plan can't be sold and what else a save changes, can't forget a limit, and never leaves a half-made plan on sale.

**Architecture:** The server finds the problems; the admin turns them into the approved sentences in one place. Notices are worked out in the browser from the plans it already has. The new plan form saves the plan hidden, then its lengths and modules, and switches it on last.

**Tech Stack:** Next.js App Router, Refine, TanStack Query, next-intl, Vitest, Storybook (storywall).

**Spec:** [2026-12-29-no-broken-plan-on-sale-design.md](../specs/2026-12-29-no-broken-plan-on-sale-design.md)

**The set, in building order:** [modules that bring modules](2026-12-29-modules-bring-modules.md),
[backend](2026-12-29-no-broken-plan-backend.md), [host screens](2026-12-29-no-broken-plan-host.md) and this plan, then
[check and release](2026-12-29-plan-rules-check-and-release.md).

## Rules for every task

- Not merged before the December release is live. Push only when the owner says so.
- Test first: write it, see it fail, write the code, see it pass, commit by file name. Never `git add -A`, never a bare `git stash`.
- Only the approved words, in both languages. Everything else reuses a key that exists.
- No plain logic in components: it goes to a hook or `lib/`. A JSX comment above every section. Class lists with `cn()`.
- Never `npm run dev` here. The dev server is `npx next dev --webpack -p <port>`; `git checkout -- AGENTS.md` after it.

---

## Part 2, frontend: the admin half (tasks E1 to E14)

Repo: storywall, worktree `C:/Users/User/WebstormProjects/storywall/.claude/worktrees/practical-shtern-763af3`. Every command runs there.

- Line numbers are those of commit 5b54e58d. Earlier tasks move some of them, so match on the quoted lines.
- All of part 1's admin half (D1 to D5) goes first. Then E1 to E12 in order, E14 after F6 of
  [no-broken-plan-host](2026-12-29-no-broken-plan-host.md), and E13 last. What each one needs is named in it.
- This goes live before the backend. Every new field from the server is optional, and an old answer gives no problems and no paid
  event count.
- Texts: only the ten approved ones, and words the app already has.

| Word | Means |
|---|---|
| on sale | public and assignable, "Live" in the admin |
| problem | something that keeps a plan off sale. The server finds it. |
| notice | something worth knowing that blocks nothing. The admin works it out. |
| length | a duration an event plan is sold at (`initialOptions`) |

| Task | What it changes | Needs |
|---|---|---|
| E1 | types, error codes, the ten texts, problems as sentences | |
| E2 | the list of reasons under a refused save | E1 |
| E3 | the notices | E1, E2 |
| E4 | the "Up to / Unlimited" control for a plan's limits | |
| E5 | that control in the plan editor | E4 |
| E6 | problems and notices in the plan editor and its confirmation | E2, E3, E5 |
| E7 | refusals in the plan editor, the durations editor and the extension drawer | E2, E6 |
| E8 | lengths of a new plan are never made twice | |
| E9 | the new plan form's requests, in order | E5 |
| E10 | the new plan form | D2, E2, E3, E4, E8, E9 |
| E11 | guest upload on and locked without Posts | |
| E12 | refusals, notices and the Members limit in the modules grid | D1, D3, E2, E3, E4, E11 |
| E14 | the other places that read a plan's guests, date or place | F5 and F6 of [no-broken-plan-host](2026-12-29-no-broken-plan-host.md) |
| E13 | the whole check, last | all |

---

### Task E1: Problems as sentences

**Files:**
- Create: `lib/planProblems.ts`
- Modify: `lib/api/types.ts:205-206`, `lib/api/errors.ts:215`, `lib/api/errorMessageKeys.ts:379`
- Modify: `messages/en.json:4801-4803`, `messages/el.json:4919-4921`
- Test: `lib/planProblems.test.ts`

First check that 5231 and 5232 are still the numbers in guestwall-be's `ErrorCode.java`. If the backend took others, use those.

- [ ] **Step 1: Write the failing test**

Create `lib/planProblems.test.ts`:

```ts
import { createTranslator, type Messages } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api/client';
import type { PlanProblemCode, PlanProblemDto } from '@/lib/api/types';
import { formatMoney } from '@/lib/billing';
import { type PlanProblemContext, planProblemLines, planProblemsOf, planRefusalLines } from '@/lib/planProblems';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

function context(locale: 'en' | 'el'): PlanProblemContext {
    const messages = locale === 'en' ? en : el;
    const modules = messages.Modules as unknown as Record<string, { name: string }>;
    return {
        t: createTranslator({ locale, messages: messages as Messages, namespace: 'AdminPage.plans' }),
        moduleName: (moduleKey) => modules[moduleKey].name,
        money: (amountMinor, currency) => formatMoney(locale, amountMinor, currency),
    };
}

function problem(code: PlanProblemCode, overrides: Partial<PlanProblemDto> = {}): PlanProblemDto {
    return { code, moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null, ...overrides };
}

const needsPosts = problem('NEEDS_POSTS', { moduleKeys: ['stories', 'vendors'] });
const needsEither = problem('NEEDS_POSTS_OR_INVITATION', { moduleKeys: ['rsvp', 'wishlist'] });
const tooLow = (months: number) => problem('PRICE_TOO_LOW', { kind: 'INITIAL', months, minimumAmountMinor: 50, currency: 'EUR' });
const refusal = (errorCode: number, details: Record<string, unknown>) => new ApiError(409, { errorCode, details });

describe('planProblemLines', () => {
    it('says each problem in English', () => {
        const problems = [needsPosts, needsEither, problem('NOTHING_TO_OPEN'), tooLow(6), tooLow(1), problem('NO_DURATION')];
        expect(planProblemLines(problems, context('en'))).toEqual([
            "Guests can't use these without Posts: Stories, Vendors.",
            "Guests can't use these without Posts or Online invitation: RSVP, Gift account.",
            "Guests can't open anything on this plan. Add Posts, Gallery, Wishbook or Online invitation.",
            `The price for 6 months is too low to charge. The minimum is ${formatMoney('en', 50, 'EUR')}.`,
            `The price for 1 month is too low to charge. The minimum is ${formatMoney('en', 50, 'EUR')}.`,
            "No durations yet. Hosts can't buy this plan until you add one.",
        ]);
    });

    it('says each problem in Greek', () => {
        const problems = [needsPosts, needsEither, problem('NOTHING_TO_OPEN'), tooLow(6), tooLow(1)];
        expect(planProblemLines(problems, context('el'))).toEqual([
            'Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς Δημοσιεύσεις: Ιστορίες, Επαγγελματίες.',
            'Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς Δημοσιεύσεις ή Ηλεκτρονική πρόσκληση: RSVP, Λογαριασμός δώρου.',
            'Οι καλεσμένοι δεν μπορούν να ανοίξουν τίποτα σε αυτό το πλάνο. Προσθέστε Δημοσιεύσεις, Συλλογή, Βιβλίο Ευχών ή Ηλεκτρονική πρόσκληση.',
            `Η τιμή για 6 μήνες είναι πολύ χαμηλή για χρέωση. Το ελάχιστο είναι ${formatMoney('el', 50, 'EUR')}.`,
            `Η τιμή για 1 μήνα είναι πολύ χαμηλή για χρέωση. Το ελάχιστο είναι ${formatMoney('el', 50, 'EUR')}.`,
        ]);
    });

    it('says the same thing once', () => {
        const extension = { ...tooLow(6), kind: 'EXTENSION' as const };
        expect(planProblemLines([tooLow(6), extension], context('en'))).toHaveLength(1);
    });

    it('leaves out a problem it has no words for', () => {
        const unknown = problem('SOMETHING_NEW' as PlanProblemCode);
        const withoutCurrency = problem('PRICE_TOO_LOW', { kind: 'INITIAL', months: 6 });
        expect(planProblemLines([unknown, withoutCurrency], context('en'))).toEqual([]);
    });
});

describe('planProblemsOf', () => {
    it('reads the problems of a plan that may not go on sale', () => {
        expect(planProblemsOf(refusal(5231, { problems: [needsPosts] }))).toEqual([needsPosts]);
    });

    it('is empty for any other error', () => {
        expect(planProblemsOf(refusal(5021, { currency: 'XYZ' }))).toEqual([]);
        expect(planProblemsOf(refusal(5231, {}))).toEqual([]);
        expect(planProblemsOf(new Error('offline'))).toEqual([]);
    });
});

describe('planRefusalLines', () => {
    it('gives every problem of a refused plan', () => {
        expect(planRefusalLines(refusal(5231, { problems: [needsPosts, problem('NOTHING_TO_OPEN')] }), context('en'))).toHaveLength(2);
    });

    it('names a currency we cannot charge in', () => {
        expect(planRefusalLines(refusal(5021, { currency: 'XYZ' }), context('en'))).toEqual(["We can't charge in XYZ."]);
        expect(planRefusalLines(refusal(5021, { currency: 'XYZ' }), context('el'))).toEqual(['Δεν γίνεται χρέωση σε XYZ.']);
    });

    it('counts the events that need Posts', () => {
        const lines = (locale: 'en' | 'el', eventCount: number) => planRefusalLines(refusal(5232, { eventCount }), context(locale));
        expect(lines('en', 1)).toEqual(["Posts can't be removed: 1 event is on this plan."]);
        expect(lines('en', 3)).toEqual(["Posts can't be removed: 3 events are on this plan."]);
        expect(lines('el', 1)).toEqual(['Η ενότητα Δημοσιεύσεις δεν μπορεί να αφαιρεθεί: 1 εκδήλωση έχει αυτό το πλάνο.']);
        expect(lines('el', 3)).toEqual(['Η ενότητα Δημοσιεύσεις δεν μπορεί να αφαιρεθεί: 3 εκδηλώσεις έχουν αυτό το πλάνο.']);
    });

    it('is empty for an error without reasons', () => {
        expect(planRefusalLines(refusal(5021, {}), context('en'))).toEqual([]);
        expect(planRefusalLines(refusal(2001, {}), context('en'))).toEqual([]);
        expect(planRefusalLines(null, context('en'))).toEqual([]);
    });
});
```

- [ ] **Step 2: Run it, see it fail**

Run: `npx vitest run lib/planProblems.test.ts`
Expected: `Failed to resolve import "@/lib/planProblems"`.

- [ ] **Step 3: Write the code**

In `lib/api/types.ts`, lines 205-206, replace

```ts
    requirements: PlanRequirementsDto | null;
}
```

with

```ts
    requirements: PlanRequirementsDto | null;
    // Admin answers only: what is wrong with a plan on sale. Missing or empty when nothing is.
    problems?: PlanProblemDto[] | null;
    // Admin answers only: how many paid events are on the plan.
    paidEventCount?: number | null;
}

export type PlanProblemCode = 'NEEDS_POSTS' | 'NEEDS_POSTS_OR_INVITATION' | 'NOTHING_TO_OPEN' | 'PRICE_TOO_LOW' | 'NO_DURATION';

// One thing that keeps a plan off sale.
export interface PlanProblemDto {
    code: PlanProblemCode;
    // The modules guests can't use. Filled for the two NEEDS_ codes only.
    moduleKeys: ModuleKey[];
    // The length whose price is too low. Filled for PRICE_TOO_LOW only.
    kind: CoverageOptionKind | null;
    months: number | null;
    minimumAmountMinor: number | null;
    currency: string | null;
}
```

In `lib/api/errors.ts`, line 215, replace

```ts
    INQUIRY_ALREADY_SENT: 5230,
```

with

```ts
    INQUIRY_ALREADY_SENT: 5230,
    PLAN_TIER_NOT_SELLABLE: 5231,
    PLAN_TIER_POSTS_REQUIRED: 5232,
```

In `lib/api/errorMessageKeys.ts`, line 379, replace

```ts
    [ERROR_CODES.CONFLICT]: 'conflict',
```

with

```ts
    // Admin only. The admin screens show the reasons instead (lib/planProblems.ts).
    [ERROR_CODES.PLAN_TIER_NOT_SELLABLE]: 'conflict',
    [ERROR_CODES.PLAN_TIER_POSTS_REQUIRED]: 'conflict',
    [ERROR_CODES.CONFLICT]: 'conflict',
```

In `messages/en.json`, lines 4801-4803, replace

```json
                "createSuccess": "{plan} created."
            },
            "restore": "Restore",
```

with

```json
                "createSuccess": "{plan} created.",
                "savedHidden": "{plan} was saved as hidden. It isn't on sale."
            },
            "problems": {
                "needsPosts": "Guests can't use these without {posts}: {modules}.",
                "needsPostsOrInvitation": "Guests can't use these without {posts} or {invitation}: {modules}.",
                "nothingToOpen": "Guests can't open anything on this plan. Add {posts}, {gallery}, {wishbook} or {invitation}.",
                "priceTooLow": "The price for {months, plural, one {# month} other {# months}} is too low to charge. The minimum is {amount}.",
                "currency": "We can't charge in {currency}.",
                "postsRequired": "{posts} can't be removed: {count, plural, one {# event is} other {# events are}} on this plan."
            },
            "notices": {
                "lostUpgrade": "No upgrade from {from} to {to}. Missing: {modules}.",
                "noExtension": "No extension on sale.",
                "paidEvents": "This also changes {count, plural, one {# paid event} other {# paid events}}."
            },
            "restore": "Restore",
```

In `messages/el.json`, lines 4919-4921, replace

```json
                "createSuccess": "Το {plan} δημιουργήθηκε."
            },
            "restore": "Επαναφορά",
```

with

```json
                "createSuccess": "Το {plan} δημιουργήθηκε.",
                "savedHidden": "Το {plan} αποθηκεύτηκε ως κρυφό. Δεν πωλείται."
            },
            "problems": {
                "needsPosts": "Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς {posts}: {modules}.",
                "needsPostsOrInvitation": "Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς {posts} ή {invitation}: {modules}.",
                "nothingToOpen": "Οι καλεσμένοι δεν μπορούν να ανοίξουν τίποτα σε αυτό το πλάνο. Προσθέστε {posts}, {gallery}, {wishbook} ή {invitation}.",
                "priceTooLow": "Η τιμή για {months, plural, one {# μήνα} other {# μήνες}} είναι πολύ χαμηλή για χρέωση. Το ελάχιστο είναι {amount}.",
                "currency": "Δεν γίνεται χρέωση σε {currency}.",
                "postsRequired": "Η ενότητα {posts} δεν μπορεί να αφαιρεθεί: {count, plural, one {# εκδήλωση έχει} other {# εκδηλώσεις έχουν}} αυτό το πλάνο."
            },
            "notices": {
                "lostUpgrade": "Δεν γίνεται αναβάθμιση από {from} σε {to}. {count, plural, one {Λείπει} other {Λείπουν}}: {modules}.",
                "noExtension": "Δεν πωλείται παράταση.",
                "paidEvents": "Αλλάζει και {count, plural, one {# πληρωμένη εκδήλωση} other {# πληρωμένες εκδηλώσεις}}."
            },
            "restore": "Επαναφορά",
```

Create `lib/planProblems.ts`:

```ts
import { ApiError } from '@/lib/api/client';
import { ERROR_CODES, getErrorCode } from '@/lib/api/errors';
import type { ModuleKey, PlanProblemDto } from '@/lib/api/types';

// What a problem needs to become a sentence. `t` reads AdminPage.plans.
export type PlanProblemContext = {
    t: (key: string, values?: Record<string, string | number>) => string;
    moduleName: (moduleKey: ModuleKey) => string;
    money: (amountMinor: number, currency: string) => string;
};

function detailOf(error: unknown, key: string): unknown {
    const details = error instanceof ApiError ? error.problem?.details : undefined;
    return typeof details === 'object' && details !== null ? (details as Record<string, unknown>)[key] : undefined;
}

// 409 5231: everything that keeps the plan off sale. Empty for any other error.
export function planProblemsOf(error: unknown): PlanProblemDto[] {
    if (getErrorCode(error) !== ERROR_CODES.PLAN_TIER_NOT_SELLABLE) return [];
    const problems = detailOf(error, 'problems');
    return Array.isArray(problems) ? (problems as PlanProblemDto[]) : [];
}

function planProblemLine(problem: PlanProblemDto, { t, moduleName, money }: PlanProblemContext): string | null {
    const modules = problem.moduleKeys.map(moduleName).join(', ');
    const posts = moduleName('posts');
    const invitation = moduleName('save_my_date');
    switch (problem.code) {
        case 'NEEDS_POSTS':
            return t('problems.needsPosts', { posts, modules });
        case 'NEEDS_POSTS_OR_INVITATION':
            return t('problems.needsPostsOrInvitation', { posts, invitation, modules });
        case 'NOTHING_TO_OPEN':
            return t('problems.nothingToOpen', { posts, invitation, gallery: moduleName('gallery'), wishbook: moduleName('wishbook') });
        case 'PRICE_TOO_LOW':
            if (problem.months === null || problem.minimumAmountMinor === null || !problem.currency) return null;
            return t('problems.priceTooLow', { months: problem.months, amount: money(problem.minimumAmountMinor, problem.currency) });
        case 'NO_DURATION':
            return t('durations.empty');
        default:
            // A code this version doesn't know yet.
            return null;
    }
}

export function planProblemLines(problems: PlanProblemDto[], ctx: PlanProblemContext): string[] {
    return [...new Set(problems.flatMap((problem) => planProblemLine(problem, ctx) ?? []))];
}

// Why the server refused a plan request. Empty when it gives no reason of its own.
export function planRefusalLines(error: unknown, ctx: PlanProblemContext): string[] {
    const code = getErrorCode(error);
    const currency = detailOf(error, 'currency');
    if (code === ERROR_CODES.PLAN_TIER_CURRENCY_UNSUPPORTED && typeof currency === 'string') return [ctx.t('problems.currency', { currency })];
    const count = detailOf(error, 'eventCount');
    if (code === ERROR_CODES.PLAN_TIER_POSTS_REQUIRED && typeof count === 'number') {
        return [ctx.t('problems.postsRequired', { posts: ctx.moduleName('posts'), count })];
    }
    return planProblemLines(planProblemsOf(error), ctx);
}
```

- [ ] **Step 4: Run it, see it pass**

Run: `npx vitest run lib/planProblems.test.ts && npx tsc --noEmit`
Expected: 10 tests pass, no type errors.

- [ ] **Step 5: Commit**

```bash
git add lib/planProblems.ts lib/planProblems.test.ts lib/api/types.ts lib/api/errors.ts lib/api/errorMessageKeys.ts messages/en.json messages/el.json
git commit -m "Say what keeps a plan off sale" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E2: The reasons under a refused save

`PlanRequestError` is the one error line of every plan request. It lists the server's reasons, or shows the message it shows today.
`usePlatformModuleLabel` names a module from the platform's whole list. E3's notices use it too, so a refusal and a notice never name one
module differently.

**Files:**
- Create: `hooks/usePlatformModuleLabel.ts`, `hooks/usePlanProblemText.ts`
- Create: `components/admin/plans/PlanProblemList.tsx`, `components/admin/plans/PlanRequestError.tsx`
- Create: `components/admin/plans/PlanRequestError.stories.tsx`
- Test: `components/admin/plans/PlanRequestError.test.tsx`

Needs E1.

- [ ] **Step 1: Write the failing test**

Create `components/admin/plans/PlanRequestError.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { ApiError } from '@/lib/api/client';
import messages from '@/messages/en.json';

// A module the app has no name of its own for yet.
const GUEST_GAMES = { id: 'm1', moduleKey: 'guest_games', name: 'Games night', description: null, isEnabled: true, sortOrder: 0 };
vi.mock('@/hooks/useAdmin', () => ({ useAdminPlatformModules: () => ({ data: [GUEST_GAMES] }) }));

function renderError(error: unknown) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <PlanRequestError error={error} />
        </NextIntlClientProvider>,
    );
}

afterEach(cleanup);

describe('PlanRequestError', () => {
    it('lists every problem of a refused plan', () => {
        const none = { kind: null, months: null, minimumAmountMinor: null, currency: null };
        const problems = [
            { code: 'NEEDS_POSTS', moduleKeys: ['quiz_polls'], ...none },
            { code: 'NO_DURATION', moduleKeys: [], ...none },
        ];
        renderError(new ApiError(409, { errorCode: 5231, details: { problems } }));

        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
            "Guests can't use these without Posts: Quiz & Polls.",
            messages.AdminPage.plans.durations.empty,
        ]);
    });

    it("calls a module the app has no name for what the platform's list calls it", () => {
        const problem = { code: 'NEEDS_POSTS', moduleKeys: ['guest_games'], kind: null, months: null, minimumAmountMinor: null, currency: null };
        renderError(new ApiError(409, { errorCode: 5231, details: { problems: [problem] } }));
        expect(screen.getByRole('listitem')).toHaveTextContent("Guests can't use these without Posts: Games night.");
    });

    it('shows the usual message when the server gives no reasons', () => {
        renderError(new ApiError(404, { errorCode: 2001 }));
        expect(screen.getByRole('alert')).toHaveTextContent(messages.AdminPage.errors.notFound);
    });

    it("keeps the server's own words about a discount campaign", () => {
        renderError(new ApiError(409, { errorCode: 5207, detail: 'Spring sale makes this too cheap.' }));
        expect(screen.getByRole('alert')).toHaveTextContent('Spring sale makes this too cheap.');
    });

    it('shows nothing without an error', () => {
        const { container } = renderError(null);
        expect(container).toBeEmptyDOMElement();
    });
});
```

- [ ] **Step 2: Run it, see it fail**

Run: `npx vitest run components/admin/plans/PlanRequestError.test.tsx`
Expected: `Failed to resolve import "@/components/admin/plans/PlanRequestError"`.

- [ ] **Step 3: Write the code**

Create `hooks/usePlatformModuleLabel.ts`:

```ts
'use client';

import { useAdminPlatformModules } from '@/hooks/useAdmin';
import { useLocalizedModuleLabel } from '@/hooks/useLocalizedModuleLabel';
import type { PlatformModuleResponseDto } from '@/lib/api/types';

const NO_MODULES: PlatformModuleResponseDto[] = [];

// Names any module, also one the event type at hand doesn't offer.
export function usePlatformModuleLabel() {
    const { data } = useAdminPlatformModules();
    return useLocalizedModuleLabel(data ?? NO_MODULES);
}
```

Create `hooks/usePlanProblemText.ts`:

```ts
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { usePlatformModuleLabel } from '@/hooks/usePlatformModuleLabel';
import type { PlanProblemDto } from '@/lib/api/types';
import { formatMoney } from '@/lib/billing';
import { type PlanProblemContext, planProblemLines, planRefusalLines } from '@/lib/planProblems';

// A plan's problems, and why a request about it was refused, as sentences.
export function usePlanProblemText() {
    const t = useTranslations('AdminPage.plans');
    const locale = useLocale();
    const moduleLabel = usePlatformModuleLabel();

    return useMemo(() => {
        const ctx: PlanProblemContext = {
            t,
            moduleName: (moduleKey) => moduleLabel(moduleKey).name,
            money: (amountMinor, currency) => formatMoney(locale, amountMinor, currency),
        };
        return {
            problemLines: (problems: PlanProblemDto[]) => planProblemLines(problems, ctx),
            refusalLines: (error: unknown) => planRefusalLines(error, ctx),
        };
    }, [locale, moduleLabel, t]);
}
```

Create `components/admin/plans/PlanProblemList.tsx`:

```tsx
export function PlanProblemList({ lines }: { lines: string[] }) {
    if (lines.length === 0) return null;

    return (
        <ul className="space-y-1 text-sm text-status-danger">
            {lines.map((line) => (
                <li key={line}>{line}</li>
            ))}
        </ul>
    );
}
```

Create `components/admin/plans/PlanRequestError.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';

import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { usePlanProblemText } from '@/hooks/usePlanProblemText';
import { adminErrorMessageKey, adminServerDetail } from '@/lib/adminUtils';

// Why a plan request failed: the server's reasons when it gives them, the usual message otherwise.
export function PlanRequestError({ error, className }: { error: unknown; className?: string }) {
    const t = useTranslations('AdminPage');
    const { refusalLines } = usePlanProblemText();

    if (!error) return null;
    const reasons = refusalLines(error);

    return (
        <div role="alert" className={className}>
            <PlanProblemList lines={reasons.length > 0 ? reasons : [adminServerDetail(error) ?? t(`errors.${adminErrorMessageKey(error)}`)]} />
        </div>
    );
}
```

Create `components/admin/plans/PlanRequestError.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAdminShell } from '@/.storybook/admin';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { ApiError } from '@/lib/api/client';
import type { PlanProblemDto } from '@/lib/api/types';

const NONE = { moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null };

const PROBLEMS: PlanProblemDto[] = [
    { ...NONE, code: 'NEEDS_POSTS', moduleKeys: ['stories', 'playlist', 'quiz_polls'] },
    { ...NONE, code: 'NEEDS_POSTS_OR_INVITATION', moduleKeys: ['rsvp', 'wishlist'] },
    { ...NONE, code: 'NOTHING_TO_OPEN' },
    { ...NONE, code: 'PRICE_TOO_LOW', kind: 'INITIAL', months: 3, minimumAmountMinor: 50, currency: 'EUR' },
    { ...NONE, code: 'NO_DURATION' },
];

const refusal = (errorCode: number, details: Record<string, unknown>) => new ApiError(409, { errorCode, details });

const meta = {
    title: 'Admin/Plans/Refusal',
    component: PlanRequestError,
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof PlanRequestError>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EveryProblem: Story = { args: { error: refusal(5231, { problems: PROBLEMS }) } };
export const Currency: Story = { args: { error: refusal(5021, { currency: 'XYZ' }) } };
export const PostsRequired: Story = { args: { error: refusal(5232, { eventCount: 3 }) } };
```

- [ ] **Step 4: Run it, see it pass**

Run: `npx vitest run components/admin/plans/PlanRequestError.test.tsx`
Expected: 5 tests pass.

- [ ] **Step 5: Commit**

```bash
git add hooks/usePlatformModuleLabel.ts hooks/usePlanProblemText.ts components/admin/plans/PlanProblemList.tsx components/admin/plans/PlanRequestError.tsx components/admin/plans/PlanRequestError.test.tsx components/admin/plans/PlanRequestError.stories.tsx
git commit -m "List the reasons a plan was refused" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E3: The notices

The rules for a lost upgrade mirror `PlanTierService.findUpgradeCandidates` and `keepsEveryModule` in guestwall-be. Both read the
modules as the plans store them.

**Files:**
- Create: `lib/planNotices.ts`, `hooks/usePlanNoticeLines.ts`
- Create: `components/admin/plans/PlanNotices.tsx`, `components/admin/plans/PlanNotices.stories.tsx`
- Test: `lib/planNotices.test.ts`, `hooks/usePlanNoticeLines.test.tsx`

Needs E1, E2.

- [ ] **Step 1: Write the failing tests**

Create `lib/planNotices.test.ts`:

```ts
import { createTranslator, type Messages } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import type { CoverageOptionResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import { affectsPaidEvents, hasNoExtension, lostUpgrades, type PlanNoticeContext, planNoticeLines, saveNoticeLines } from '@/lib/planNotices';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const ENABLED = ['posts', 'gallery', 'wishbook', 'stories'];

function length(priceAmountMinor: number, overrides: Partial<CoverageOptionResponseDto> = {}): CoverageOptionResponseDto {
    return { ...extensionFixture({ kind: 'INITIAL' }), id: `i${priceAmountMinor}`, priceAmountMinor, ...overrides };
}

const small = eventPlanFixture({ id: 'small', name: 'Small', moduleKeys: ['gallery', 'wishbook'], initialOptions: [length(2_900)] });
const big = eventPlanFixture({ id: 'big', name: 'Big', moduleKeys: ['posts', 'gallery'], initialOptions: [length(9_900)] });

describe('lostUpgrades', () => {
    const lost = (plan: PlanTierResponseDto, other: PlanTierResponseDto) =>
        lostUpgrades(plan, [plan, other], ENABLED).map(({ from, to, missing }) => [from.name, to.name, missing]);

    it('shows on both plans', () => {
        expect(lost(small, big)).toEqual([['Small', 'Big', ['wishbook']]]);
        expect(lost(big, small)).toEqual([['Small', 'Big', ['wishbook']]]);
    });

    it.each<[string, Partial<PlanTierResponseDto>]>([
        ['the dearer plan keeps every module', { moduleKeys: ['posts', 'gallery', 'wishbook'] }],
        ['they cost the same', { initialOptions: [length(2_900)] }],
        ['the other plan is hidden', { isPublic: false }],
        ['the other plan is archived', { isAssignable: false }],
        ['the other plan is for another event type', { eventTypeKey: 'BAPTISM' }],
        ['the other plan is in another currency', { priceCurrency: 'USD' }],
        ['the other plan has no length on sale', { initialOptions: [length(9_900, { active: false })] }],
    ])('has none when %s', (_name, overrides) => {
        expect(lost(small, { ...big, ...overrides })).toEqual([]);
    });

    it('reads the currency in any case, and leaves out a module that is switched off for everyone', () => {
        expect(lost(small, { ...big, priceCurrency: 'eur' })).toHaveLength(1);
        expect(lostUpgrades(small, [big], ['posts', 'gallery'])).toEqual([]);
    });

    it('compares the cheapest length on sale', () => {
        const cheaper = { ...big, initialOptions: [length(9_900), length(1_900), length(100, { active: false })] };
        expect(lost(small, cheaper)).toEqual([['Big', 'Small', ['posts']]]);
    });
});

describe('hasNoExtension', () => {
    it('counts only extensions on sale', () => {
        expect(hasNoExtension(eventPlanFixture())).toBe(true);
        expect(hasNoExtension(eventPlanFixture({ extensionOptions: [extensionFixture({ active: false })] }))).toBe(true);
        expect(hasNoExtension(eventPlanFixture({ extensionOptions: [extensionFixture()] }))).toBe(false);
    });
});

describe('affectsPaidEvents', () => {
    const before = eventPlanFixture({ paidEventCount: 2, moduleKeys: ['posts', 'schedule'], storageBytes: 1024, maxMembers: null });
    const after = (overrides: Partial<PlanTierResponseDto>) => affectsPaidEvents(before, { ...before, ...overrides });

    it('is true when a module goes or a limit drops', () => {
        expect(after({ moduleKeys: ['posts'] })).toBe(true);
        expect(after({ storageBytes: 512 })).toBe(true);
        expect(after({ maxMembers: 100 })).toBe(true);
    });

    it('leaves out the members of a plan that had no Posts, where the number meant nothing', () => {
        const wishes = { ...before, moduleKeys: ['wishbook'] };
        expect(affectsPaidEvents(wishes, { ...wishes, moduleKeys: ['wishbook', 'posts'], maxMembers: 80 })).toBe(false);
    });

    it('is false when a module comes, a limit rises or nothing changes', () => {
        expect(after({ moduleKeys: ['posts', 'schedule', 'gallery'] })).toBe(false);
        expect(after({ storageBytes: 2048 })).toBe(false);
        expect(after({ storageBytes: null })).toBe(false);
        expect(after({ name: 'Other' })).toBe(false);
    });

    it('compares the count in a module setting, where a missing one is unlimited', () => {
        const withCap = (maxSections?: number) => ({ ...before, moduleConfigs: { schedule: maxSections === undefined ? {} : { maxSections } } });
        expect(affectsPaidEvents(withCap(5), withCap(3))).toBe(true);
        expect(affectsPaidEvents(withCap(), withCap(3))).toBe(true);
        expect(affectsPaidEvents(withCap(3), withCap(5))).toBe(false);
        expect(affectsPaidEvents(withCap(3), withCap())).toBe(false);
    });

    it('is false without paid events, and when the server sends no count', () => {
        expect(affectsPaidEvents({ ...before, paidEventCount: 0 }, { ...before, moduleKeys: [] })).toBe(false);
        expect(affectsPaidEvents({ ...before, paidEventCount: undefined }, { ...before, moduleKeys: [] })).toBe(false);
    });
});

describe('the lines', () => {
    function context(locale: 'en' | 'el', plans: PlanTierResponseDto[]): PlanNoticeContext {
        const messages = locale === 'en' ? en : el;
        const modules = messages.Modules as unknown as Record<string, { name: string }>;
        return {
            t: createTranslator({ locale, messages: messages as Messages, namespace: 'AdminPage.plans' }),
            moduleName: (moduleKey) => modules[moduleKey].name,
            plans,
            enabledModuleKeys: ENABLED,
        };
    }

    it('says each notice in both languages, one and many', () => {
        const paid = { ...small, paidEventCount: 1 };
        const fewer = { ...paid, moduleKeys: ['gallery'] };
        const more = { ...small, moduleKeys: ['gallery', 'wishbook', 'stories'], paidEventCount: 4 };

        expect(planNoticeLines(small, context('en', [big]))).toEqual(['No upgrade from Small to Big. Missing: Wishbook.', 'No extension on sale.']);
        expect(planNoticeLines(small, context('el', [big]))).toEqual([
            'Δεν γίνεται αναβάθμιση από Small σε Big. Λείπει: Βιβλίο Ευχών.',
            'Δεν πωλείται παράταση.',
        ]);
        expect(planNoticeLines(more, context('el', [big]))[0]).toBe('Δεν γίνεται αναβάθμιση από Small σε Big. Λείπουν: Βιβλίο Ευχών, Ιστορίες.');
        expect(saveNoticeLines(paid, fewer, context('en', []))).toEqual(['No extension on sale.', 'This also changes 1 paid event.']);
        expect(saveNoticeLines(more, small, context('en', []))[1]).toBe('This also changes 4 paid events.');
        expect(saveNoticeLines(paid, fewer, context('el', []))[1]).toBe('Αλλάζει και 1 πληρωμένη εκδήλωση.');
        expect(saveNoticeLines(more, small, context('el', []))[1]).toBe('Αλλάζει και 4 πληρωμένες εκδηλώσεις.');
        expect(saveNoticeLines(paid, paid, context('en', []))).toEqual(['No extension on sale.']);
    });

    it('has none for an account plan', () => {
        expect(planNoticeLines(eventPlanFixture({ scope: 'ACCOUNT', eventTypeKey: null }), context('en', []))).toEqual([]);
    });
});
```

Create `hooks/usePlanNoticeLines.test.tsx`:

```tsx
import { renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import messages from '@/messages/en.json';

// A module the app has no name of its own for yet. The platform's list has been renamed since the plans were read.
const GUEST_GAMES = { id: 'm1', moduleKey: 'guest_games', name: 'Games night', description: null, isEnabled: true, sortOrder: 0 };
vi.mock('@/hooks/useAdmin', () => ({ useAdminPlatformModules: () => ({ data: [GUEST_GAMES] }) }));

const sold = (priceAmountMinor: number) => [extensionFixture({ kind: 'INITIAL', priceAmountMinor })];
const small = eventPlanFixture({ id: 'small', name: 'Small', moduleKeys: ['guest_games'], initialOptions: sold(2_900), extensionOptions: sold(900) });
const big = eventPlanFixture({ id: 'big', name: 'Big', moduleKeys: ['posts'], initialOptions: sold(9_900) });
const plans = [small, big];

function wrapper({ children }: { children: ReactNode }) {
    return (
        <NextIntlClientProvider locale="en" messages={messages}>
            {children}
        </NextIntlClientProvider>
    );
}

describe('usePlanNoticeLines', () => {
    it("names a module as the platform's list does, like a refusal", () => {
        const offered = [{ ...GUEST_GAMES, name: 'guest_games' }];
        const { result } = renderHook(() => usePlanNoticeLines(plans, offered), { wrapper });
        expect(result.current.noticeLines(small)).toEqual(['No upgrade from Small to Big. Missing: Games night.']);
    });

    it('speaks only of the modules the event type offers', () => {
        const { result } = renderHook(() => usePlanNoticeLines(plans, []), { wrapper });
        expect(result.current.noticeLines(small)).toEqual([]);
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run lib/planNotices.test.ts hooks/usePlanNoticeLines.test.tsx`
Expected: `Failed to resolve import "@/lib/planNotices"` and `Failed to resolve import "@/hooks/usePlanNoticeLines"`.

- [ ] **Step 3: Write the code**

Create `lib/planNotices.ts`:

```ts
import { visibilityOf } from '@/lib/adminVisibility';
import type { CoverageOptionResponseDto, ModuleKey, PlanTierResponseDto } from '@/lib/api/types';
import { configCount } from '@/lib/planModuleConfig';

// What the notices read of a plan, so the new plan form can ask about one that isn't saved yet.
export type NoticePlan = Pick<PlanTierResponseDto, 'id' | 'name' | 'eventTypeKey' | 'isPublic' | 'isAssignable' | 'priceCurrency' | 'moduleKeys'> & {
    initialOptions: Pick<CoverageOptionResponseDto, 'active' | 'priceAmountMinor'>[];
    extensionOptions: Pick<CoverageOptionResponseDto, 'active'>[];
};

type SavedPlan = Pick<PlanTierResponseDto, 'moduleKeys' | 'storageBytes' | 'maxMembers' | 'moduleConfigs' | 'paidEventCount'>;

export type LostUpgrade = { from: NoticePlan; to: NoticePlan; missing: ModuleKey[] };

export type PlanNoticeContext = {
    // Reads AdminPage.plans.
    t: (key: string, values?: Record<string, string | number>) => string;
    moduleName: (moduleKey: ModuleKey) => string;
    plans: NoticePlan[];
    enabledModuleKeys: ModuleKey[];
};

// The cheapest length on sale, null when there is none.
function fromPrice(plan: NoticePlan): number | null {
    const prices = plan.initialOptions.filter((option) => option.active).map((option) => option.priceAmountMinor);
    return prices.length > 0 ? Math.min(...prices) : null;
}

// The other plans on sale that this one can't upgrade to or from, because the dearer of the two lacks a module of the
// cheaper. Mirrors findUpgradeCandidates and keepsEveryModule in guestwall-be's PlanTierService.
export function lostUpgrades(plan: NoticePlan, plans: NoticePlan[], enabledModuleKeys: ModuleKey[]): LostUpgrade[] {
    return plans.flatMap((other) => {
        if (other.id === plan.id || other.eventTypeKey !== plan.eventTypeKey) return [];
        if (visibilityOf(plan) !== 'LIVE' || visibilityOf(other) !== 'LIVE') return [];
        if (!plan.priceCurrency || plan.priceCurrency.toUpperCase() !== other.priceCurrency?.toUpperCase()) return [];
        const price = fromPrice(plan);
        const otherPrice = fromPrice(other);
        if (price === null || otherPrice === null || price === otherPrice) return [];
        const [from, to] = price < otherPrice ? [plan, other] : [other, plan];
        const missing = from.moduleKeys.filter((key) => enabledModuleKeys.includes(key) && !to.moduleKeys.includes(key));
        return missing.length > 0 ? [{ from, to, missing }] : [];
    });
}

export function hasNoExtension(plan: Pick<NoticePlan, 'extensionOptions'>): boolean {
    return !plan.extensionOptions.some((option) => option.active);
}

// null is unlimited.
function isLowered(before: number | null, after: number | null): boolean {
    return after !== null && (before === null || after < before);
}

function lowersModuleCount(moduleKey: ModuleKey, before: SavedPlan, after: SavedPlan): boolean {
    const saved = before.moduleConfigs?.[moduleKey];
    const next = after.moduleConfigs?.[moduleKey];
    return Object.keys(next ?? {}).some((key) => isLowered(configCount(saved, key), configCount(next, key)));
}

// Whether a save takes something away from events that have paid. Admin plan answers carry no module settings, so
// those count only where the caller fills them in on both sides (the modules grid).
export function affectsPaidEvents(before: SavedPlan, after: SavedPlan): boolean {
    if (!before.paidEventCount) return false;
    return (
        before.moduleKeys.some((key) => !after.moduleKeys.includes(key) || lowersModuleCount(key, before, after)) ||
        isLowered(before.storageBytes, after.storageBytes) ||
        // Without Posts an event takes no guests, so the old number meant nothing.
        (before.moduleKeys.includes('posts') && isLowered(before.maxMembers, after.maxMembers))
    );
}

// The notices of a plan as it is.
export function planNoticeLines(plan: NoticePlan, { t, moduleName, plans, enabledModuleKeys }: PlanNoticeContext): string[] {
    // Account plans have no upgrades and no lengths.
    if (plan.eventTypeKey === null) return [];
    const lines = lostUpgrades(plan, plans, enabledModuleKeys).map(({ from, to, missing }) =>
        t('notices.lostUpgrade', { from: from.name, to: to.name, modules: missing.map(moduleName).join(', '), count: missing.length }),
    );
    if (hasNoExtension(plan)) lines.push(t('notices.noExtension'));
    return [...new Set(lines)];
}

// The notices of a plan as a save would leave it.
export function saveNoticeLines(before: SavedPlan, after: NoticePlan & SavedPlan, ctx: PlanNoticeContext): string[] {
    const lines = planNoticeLines(after, ctx);
    return affectsPaidEvents(before, after) ? [...lines, ctx.t('notices.paidEvents', { count: before.paidEventCount ?? 0 })] : lines;
}
```

Create `hooks/usePlanNoticeLines.ts`:

```ts
'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { usePlatformModuleLabel } from '@/hooks/usePlatformModuleLabel';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import { type NoticePlan, type PlanNoticeContext, planNoticeLines, saveNoticeLines } from '@/lib/planNotices';

// A plan's notices as sentences, measured against the other plans. `modules` are the ones the event type offers: a notice
// speaks of no other.
export function usePlanNoticeLines(plans: PlanTierResponseDto[], modules: PlatformModuleResponseDto[]) {
    const t = useTranslations('AdminPage.plans');
    const moduleLabel = usePlatformModuleLabel();

    return useMemo(() => {
        const ctx: PlanNoticeContext = {
            t,
            moduleName: (moduleKey) => moduleLabel(moduleKey).name,
            plans,
            enabledModuleKeys: modules.filter((module) => module.isEnabled).map((module) => module.moduleKey),
        };
        return {
            noticeLines: (plan: NoticePlan) => planNoticeLines(plan, ctx),
            saveNoticeLines: (before: PlanTierResponseDto, after: PlanTierResponseDto) => saveNoticeLines(before, after, ctx),
        };
    }, [moduleLabel, modules, plans, t]);
}
```

Create `components/admin/plans/PlanNotices.tsx`:

```tsx
export function PlanNotices({ lines }: { lines: string[] }) {
    if (lines.length === 0) return null;

    return (
        <ul className="space-y-1 rounded-lg bg-status-warn-wash px-3 py-2 text-sm text-status-warn">
            {lines.map((line) => (
                <li key={line}>{line}</li>
            ))}
        </ul>
    );
}
```

Create `components/admin/plans/PlanNotices.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAdminShell } from '@/.storybook/admin';
import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

const MODULES: PlatformModuleResponseDto[] = ['posts', 'gallery', 'wishbook'].map((moduleKey, sortOrder) => ({
    id: moduleKey,
    moduleKey,
    name: moduleKey,
    description: null,
    isEnabled: true,
    sortOrder,
}));

const small = eventPlanFixture({
    id: 'small',
    name: 'Photo QR',
    moduleKeys: ['gallery', 'wishbook'],
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 2_900 })],
    extensionOptions: [extensionFixture()],
    paidEventCount: 3,
});
const big = eventPlanFixture({
    id: 'big',
    name: 'Classic',
    moduleKeys: ['posts', 'gallery'],
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 9_900 })],
});

// Made the way the screens make them, so the stories follow the language.
function Notices({ plan, plans, after }: { plan: PlanTierResponseDto; plans: PlanTierResponseDto[]; after?: PlanTierResponseDto }) {
    const { noticeLines, saveNoticeLines } = usePlanNoticeLines(plans, MODULES);
    return <PlanNotices lines={after ? saveNoticeLines(plan, after) : noticeLines(plan)} />;
}

const meta = {
    title: 'Admin/Plans/Notices',
    component: Notices,
    args: { plan: small, plans: [] },
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof Notices>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LostUpgrade: Story = { args: { plans: [big] } };
export const NoExtension: Story = { args: { plan: { ...small, extensionOptions: [] } } };
export const PaidEvents: Story = { args: { after: { ...small, moduleKeys: ['gallery'] } } };
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run lib/planNotices.test.ts hooks/usePlanNoticeLines.test.tsx && npx tsc --noEmit`
Expected: 20 tests pass, no type errors.

- [ ] **Step 5: Commit**

```bash
git add lib/planNotices.ts lib/planNotices.test.ts hooks/usePlanNoticeLines.ts hooks/usePlanNoticeLines.test.tsx components/admin/plans/PlanNotices.tsx components/admin/plans/PlanNotices.stories.tsx
git commit -m "Work out a plan's notices" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E4: The limits control

"Up to" or "Unlimited", the words the modules grid has. A new plan starts with neither picked. Both are real radio buttons that must
be picked, and the number must be above 0, so the browser itself holds back a form with a forgotten limit and says so in its own
words. Members show only with Posts; without Posts nothing is sent for them, so what is saved stays as it is.

**Files:**
- Create: `lib/adminPlanLimits.ts`, `components/admin/PlanLimitField.tsx`, `components/admin/PlanLimitFields.tsx`
- Create: `components/admin/PlanLimitFields.stories.tsx`
- Test: `lib/adminPlanLimits.test.ts`, `components/admin/PlanLimitFields.test.tsx`

- [ ] **Step 1: Write the failing tests**

Create `lib/adminPlanLimits.test.ts`:

```ts
import { describe, expect, it } from 'vitest';

import { editedLimitValues, membersValue, NEW_PLAN_LIMITS, type PlanLimitsDraft, planLimitsOf, planLimitValues } from '@/lib/adminPlanLimits';

const GB = 1024 ** 3;

function limits(storage: Partial<PlanLimitsDraft['storage']>, members: Partial<PlanLimitsDraft['members']> = {}): PlanLimitsDraft {
    return { storage: { ...NEW_PLAN_LIMITS.storage, ...storage }, members: { ...NEW_PLAN_LIMITS.members, ...members } };
}

describe('planLimitValues', () => {
    it('sends nothing for a limit that is not picked, and counts a new one in GB', () => {
        expect(planLimitValues(NEW_PLAN_LIMITS, true)).toEqual({ storageBytes: undefined, maxMembers: undefined });
        expect(NEW_PLAN_LIMITS.storage.unit).toBe('GB');
    });

    it('sends null for unlimited and the number for up to', () => {
        expect(planLimitValues(limits({ limited: false }, { limited: false }), true)).toEqual({ storageBytes: null, maxMembers: null });
        expect(planLimitValues(limits({ limited: true, amount: '1.5' }, { limited: true, amount: '80' }), true)).toEqual({
            storageBytes: 1.5 * GB,
            maxMembers: 80,
        });
    });

    it.each(['', '0', '-1', 'x'])('sends nothing for an amount of "%s"', (amount) => {
        expect(planLimitValues(limits({ limited: true, amount }, { limited: true, amount }), true)).toEqual({
            storageBytes: undefined,
            maxMembers: undefined,
        });
    });

    it('sends no members for a plan that takes no guests', () => {
        expect(planLimitValues(limits({ limited: false }, { limited: true, amount: '80' }), false)).toEqual({
            storageBytes: null,
            maxMembers: undefined,
        });
    });
});

describe('membersValue', () => {
    it('takes whole numbers above 0', () => {
        expect(membersValue({ limited: true, amount: '80' })).toBe(80);
        expect(membersValue({ limited: true, amount: '1.5' })).toBeUndefined();
        expect(membersValue({ limited: true, amount: '0' })).toBeUndefined();
        expect(membersValue({ limited: false, amount: '80' })).toBeNull();
        expect(membersValue(NEW_PLAN_LIMITS.members)).toBeUndefined();
    });
});

describe('planLimitsOf', () => {
    it('opens on the saved limits', () => {
        expect(planLimitsOf({ storageBytes: 5 * GB, maxMembers: 80 })).toEqual({
            storage: { limited: true, amount: '5', unit: 'GB' },
            members: { limited: true, amount: '80' },
        });
        expect(planLimitsOf({ storageBytes: null, maxMembers: null })).toEqual({
            storage: { limited: false, amount: '', unit: 'GB' },
            members: { limited: false, amount: '' },
        });
    });
});

describe('editedLimitValues', () => {
    // Shows as 1.33 GB, which is fewer bytes.
    const plan = { storageBytes: 1_431_655_765, maxMembers: 80, moduleKeys: ['posts'] };

    it('keeps the exact bytes of a storage limit nobody touched', () => {
        expect(editedLimitValues(plan, planLimitsOf(plan))).toEqual({ storageBytes: 1_431_655_765, maxMembers: 80 });
    });

    it('sends a new amount', () => {
        const { members, storage } = planLimitsOf(plan);
        expect(editedLimitValues(plan, { members, storage: { ...storage, amount: '2' } }).storageBytes).toBe(2 * GB);
        expect(editedLimitValues(plan, { members, storage: { ...storage, limited: false } }).storageBytes).toBeNull();
    });

    it('leaves the members of a plan without Posts alone', () => {
        expect(editedLimitValues({ ...plan, moduleKeys: ['gallery'] }, planLimitsOf(plan)).maxMembers).toBeUndefined();
    });
});
```

Create `components/admin/PlanLimitFields.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import { NEW_PLAN_LIMITS } from '@/lib/adminPlanLimits';
import messages from '@/messages/en.json';

function Harness({ takesGuests }: { takesGuests: boolean }) {
    const [limits, setLimits] = useState(NEW_PLAN_LIMITS);
    return (
        <form aria-label="plan">
            <PlanLimitFields limits={limits} takesGuests={takesGuests} onChangeAction={setLimits} />
        </form>
    );
}

function renderFields(takesGuests = true) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <Harness takesGuests={takesGuests} />
        </NextIntlClientProvider>,
    );
    return screen.getByRole<HTMLFormElement>('form');
}

const pick = (group: string, mode: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('radio', { name: mode }));

afterEach(cleanup);

describe('PlanLimitFields', () => {
    it('starts with nothing picked, which holds the form back', () => {
        const form = renderFields();
        for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
        expect(form.checkValidity()).toBe(false);

        pick('Storage', 'Unlimited');
        expect(form.checkValidity()).toBe(false);
        pick('Members', 'Unlimited');
        expect(form.checkValidity()).toBe(true);
    });

    it('wants a number above 0, in GB at first', () => {
        const form = renderFields(false);
        pick('Storage', 'Up to');
        expect(screen.getByRole('combobox', { name: 'Unit' })).toHaveValue('GB');
        expect(form.checkValidity()).toBe(false);

        const amount = screen.getByRole('spinbutton', { name: 'Storage' });
        fireEvent.change(amount, { target: { value: '0' } });
        expect(form.checkValidity()).toBe(false);
        fireEvent.change(amount, { target: { value: '0.5' } });
        expect(form.checkValidity()).toBe(true);
    });

    it('takes whole members only', () => {
        const form = renderFields();
        pick('Storage', 'Unlimited');
        pick('Members', 'Up to');
        const amount = screen.getByRole('spinbutton', { name: 'Members' });
        fireEvent.change(amount, { target: { value: '1.5' } });
        expect(form.checkValidity()).toBe(false);
        fireEvent.change(amount, { target: { value: '80' } });
        expect(form.checkValidity()).toBe(true);
    });

    it('asks for no members on a plan that takes no guests', () => {
        renderFields(false);
        expect(screen.queryByRole('group', { name: 'Members' })).not.toBeInTheDocument();
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run lib/adminPlanLimits.test.ts components/admin/PlanLimitFields.test.tsx`
Expected: `Failed to resolve import "@/lib/adminPlanLimits"` and `Failed to resolve import "@/components/admin/PlanLimitFields"`.

- [ ] **Step 3: Write the code**

Create `lib/adminPlanLimits.ts`:

```ts
import { storageBytesToInput, storageInputToBytes, type StorageUnit } from '@/lib/adminPlanForm';
import type { PlanTierResponseDto } from '@/lib/api/types';

// One limit as the admin picks it. `limited` is null until "Up to" or "Unlimited" is picked.
export type LimitDraft = { limited: boolean | null; amount: string };

export type PlanLimitsDraft = { storage: LimitDraft & { unit: StorageUnit }; members: LimitDraft };

// What a request carries: null is unlimited, undefined leaves the limit out.
export type PlanLimitValues = { storageBytes?: number | null; maxMembers?: number | null };

export const NEW_PLAN_LIMITS: PlanLimitsDraft = {
    storage: { limited: null, amount: '', unit: 'GB' },
    members: { limited: null, amount: '' },
};

export function planLimitsOf(plan: Pick<PlanTierResponseDto, 'storageBytes' | 'maxMembers'>): PlanLimitsDraft {
    return {
        storage: { limited: plan.storageBytes !== null, ...storageBytesToInput(plan.storageBytes) },
        members: { limited: plan.maxMembers !== null, amount: plan.maxMembers === null ? '' : String(plan.maxMembers) },
    };
}

function limitValue({ limited, amount }: LimitDraft, parse: (amount: string) => number | null): number | null | undefined {
    if (limited === null) return undefined;
    if (!limited) return null;
    const value = parse(amount);
    return value !== null && value > 0 ? value : undefined;
}

function wholeNumber(amount: string): number | null {
    const value = Number(amount);
    return Number.isInteger(value) ? value : null;
}

// The Members limit alone: null is unlimited, undefined is not picked or not a number to save.
export function membersValue(members: LimitDraft): number | null | undefined {
    return limitValue(members, wholeNumber);
}

export function planLimitValues({ storage, members }: PlanLimitsDraft, takesGuests: boolean): PlanLimitValues {
    return {
        storageBytes: limitValue(storage, (amount) => storageInputToBytes(amount, storage.unit)),
        // Without Posts an event takes no guests, so the number means nothing and stays as it is.
        maxMembers: takesGuests ? membersValue(members) : undefined,
    };
}

// The plan editor's limits. The storage field rounds to two decimals, so an untouched one keeps the plan's exact bytes.
export function editedLimitValues(
    plan: Pick<PlanTierResponseDto, 'storageBytes' | 'maxMembers' | 'moduleKeys'>,
    limits: PlanLimitsDraft,
): PlanLimitValues {
    const { limited, amount, unit } = planLimitsOf(plan).storage;
    const { storage } = limits;
    const untouched = storage.limited === limited && storage.amount === amount && storage.unit === unit;
    const values = planLimitValues(limits, plan.moduleKeys.includes('posts'));
    return untouched ? { ...values, storageBytes: plan.storageBytes } : values;
}
```

Create `components/admin/PlanLimitField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, type ReactNode, useId } from 'react';

import { adminInputClass } from '@/components/admin/AdminField';
import type { LimitDraft } from '@/lib/adminPlanLimits';
import { cn } from '@/lib/utils';

const MODES = ['upTo', 'unlimited'] as const;

// "Up to" a number or "Unlimited". One must be picked, and the browser says so when the form is sent without.
export function PlanLimitField({
    label,
    limit,
    min,
    onChangeAction,
    children,
}: {
    label: string;
    limit: LimitDraft;
    // The smallest amount, and the step between two.
    min: number;
    onChangeAction: (next: LimitDraft) => void;
    // Beside the number, such as its unit.
    children?: ReactNode;
}) {
    const t = useTranslations('AdminPage.plans.grid.cell');
    const name = useId();

    function handleModeChange(event: ChangeEvent<HTMLInputElement>) {
        onChangeAction({ limited: event.currentTarget.value === 'upTo', amount: limit.amount });
    }

    function handleAmountChange(event: ChangeEvent<HTMLInputElement>) {
        onChangeAction({ limited: limit.limited, amount: event.currentTarget.value });
    }

    return (
        <fieldset className="min-w-0">
            <legend className="mb-1.5 text-[11px] font-bold tracking-wide text-ink-muted uppercase">{label}</legend>

            {/* Up to or unlimited */}
            <div className="flex gap-1 rounded-lg bg-canvas p-1">
                {MODES.map((mode) => {
                    const picked = limit.limited === (mode === 'upTo');
                    return (
                        <label
                            key={mode}
                            className={cn(
                                'relative flex-1 cursor-pointer rounded-md px-2 py-1.5 text-center text-[12.5px] font-bold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/40',
                                picked ? 'bg-card text-ink shadow-sm' : 'text-ink-faint hover:text-ink-muted',
                            )}
                        >
                            <input
                                type="radio"
                                required
                                name={name}
                                value={mode}
                                checked={picked}
                                onChange={handleModeChange}
                                className="absolute inset-0 cursor-pointer opacity-0"
                            />
                            {t(mode)}
                        </label>
                    );
                })}
            </div>

            {/* Amount */}
            {limit.limited && (
                <div className="mt-2 flex gap-2">
                    <input
                        aria-label={label}
                        type="number"
                        required
                        min={min}
                        step={min}
                        value={limit.amount}
                        onChange={handleAmountChange}
                        className={adminInputClass('font-mono')}
                    />
                    {children}
                </div>
            )}
        </fieldset>
    );
}
```

Create `components/admin/PlanLimitFields.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { ChangeEvent } from 'react';

import { adminInputClass } from '@/components/admin/AdminField';
import { PlanLimitField } from '@/components/admin/PlanLimitField';
import { STORAGE_UNITS, type StorageUnit } from '@/lib/adminPlanForm';
import type { LimitDraft, PlanLimitsDraft } from '@/lib/adminPlanLimits';

export function PlanLimitFields({
    limits,
    takesGuests,
    onChangeAction,
}: {
    limits: PlanLimitsDraft;
    // The plan has Posts. Without it an event has no guests to limit.
    takesGuests: boolean;
    onChangeAction: (next: PlanLimitsDraft) => void;
}) {
    const t = useTranslations('AdminPage.fields');
    const { storage, members } = limits;

    function handleStorageChange(next: LimitDraft) {
        onChangeAction({ members, storage: { ...next, unit: storage.unit } });
    }

    function handleUnitChange(event: ChangeEvent<HTMLSelectElement>) {
        onChangeAction({ members, storage: { ...storage, unit: event.currentTarget.value as StorageUnit } });
    }

    function handleMembersChange(next: LimitDraft) {
        onChangeAction({ storage, members: next });
    }

    return (
        <div className="grid gap-4 sm:grid-cols-2">
            {/* Storage */}
            <PlanLimitField label={t('storage')} limit={storage} min={0.01} onChangeAction={handleStorageChange}>
                <select aria-label={t('unit')} value={storage.unit} onChange={handleUnitChange} className={adminInputClass('w-20 shrink-0')}>
                    {STORAGE_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                            {unit}
                        </option>
                    ))}
                </select>
            </PlanLimitField>

            {/* Members */}
            {takesGuests && <PlanLimitField label={t('maxMembers')} limit={members} min={1} onChangeAction={handleMembersChange} />}
        </div>
    );
}
```

Create `components/admin/PlanLimitFields.stories.tsx`:

```tsx
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { withAdminShell } from '@/.storybook/admin';
import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import { NEW_PLAN_LIMITS, planLimitsOf } from '@/lib/adminPlanLimits';

const meta = {
    title: 'Admin/Plans/Limits',
    component: PlanLimitFields,
    args: { limits: NEW_PLAN_LIMITS, takesGuests: true, onChangeAction: fn() },
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof PlanLimitFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NothingPicked: Story = {};
export const UpTo: Story = { args: { limits: planLimitsOf({ storageBytes: 50 * 1024 ** 3, maxMembers: 150 }) } };
export const Unlimited: Story = { args: { limits: planLimitsOf({ storageBytes: null, maxMembers: null }) } };
export const WithoutPosts: Story = { args: { limits: planLimitsOf({ storageBytes: 50 * 1024 ** 3, maxMembers: 150 }), takesGuests: false } };
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run lib/adminPlanLimits.test.ts components/admin/PlanLimitFields.test.tsx`
Expected: 16 tests pass.

- [ ] **Step 5: Commit**

```bash
git add lib/adminPlanLimits.ts lib/adminPlanLimits.test.ts components/admin/PlanLimitField.tsx components/admin/PlanLimitFields.tsx components/admin/PlanLimitFields.test.tsx components/admin/PlanLimitFields.stories.tsx
git commit -m "Add the up to or unlimited control for plan limits" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E5: The limits control in the plan editor

The limits move out of the form's own fields into state, so `planPatchFromFormData` takes them beside the visibility and the gift
switch. An undefined limit isn't sent, isn't cleared and isn't listed as a change.

The change count is now worked out from what the form held when it last changed. Before, each handler worked it out with the
values it knew. A limit has more than one control, and the form's own `onChange` runs after the control's, so it would have
counted with the old limit.

**Files:**
- Modify: `lib/adminPlanEditor.ts:2-6, 45-46, 53-73, 84-90, 151-152`
- Modify: `hooks/usePlanEditorState.ts:3-10, 21-23, 29-47, 53-56, 63-66`
- Modify: `hooks/usePlanEditorCard.ts:134, 148-151, 174-176`
- Modify: `components/admin/PlanEditorLimitsSection.tsx` (whole file), `components/admin/PlanEditorCard.tsx:54`
- Test: `lib/adminPlanEditor.test.ts`, `hooks/usePlanEditorState.test.tsx`

Needs E4.

- [ ] **Step 1: Write the failing tests**

`lib/adminPlanEditor.test.ts` changes in three ways. The spec asks for each: a limit is picked, no longer typed or left blank.

| Old expectation | New expectation |
|---|---|
| emptying `storageAmount` sends only `clearStorageBytes`, emptying `maxMembers` sends only `clearMaxMembers` | picking Unlimited does |
| emptying `maxMembers` is listed as "10 → unlimited" | picking Unlimited is |
| `planPatchFromFormData` takes `{ visibility, isGiftable }` | it takes `limits` too; `{}` means no limit is sent |

In `lib/adminPlanEditor.test.ts`, lines 48-113, replace

```ts
describe('planPatchFromFormData isGiftable', () => {
    it('sends the gift flag for an EVENT plan', () => {
        expect(planPatchFromFormData(plan(), form(), { visibility: 'LIVE', isGiftable: false }).isGiftable).toBe(false);
    });

    it('leaves it out for an ACCOUNT plan', () => {
        expect(
            planPatchFromFormData(plan({ scope: 'ACCOUNT', eventTypeKey: null }), form(), { visibility: 'LIVE', isGiftable: false }),
        ).not.toHaveProperty('isGiftable');
    });
});

describe('planPatchFromFormData clear flags', () => {
    const controls = { visibility: 'LIVE', isGiftable: true } as const;
    const saved = {
        storageBytes: 1024,
        maxMembers: 10,
        discountPercent: 20,
        discountStartsAt: '2026-01-01T00:00:00.000Z',
        discountEndsAt: '2026-02-01T00:00:00.000Z',
    };
    const filled = () => {
        const data = form();
        data.set('storageAmount', '1');
        data.set('storageUnit', 'GB');
        data.set('maxMembers', '10');
        data.set('discountPercent', '20');
        data.set('discountStartsAt', '2026-01-01T00:00');
        data.set('discountEndsAt', '2026-02-01T00:00');
        return data;
    };

    it.each([
        ['storageAmount', 'clearStorageBytes'],
        ['maxMembers', 'clearMaxMembers'],
        ['discountPercent', 'clearDiscountPercent'],
        ['discountStartsAt', 'clearDiscountStartsAt'],
        ['discountEndsAt', 'clearDiscountEndsAt'],
    ] as const)('emptying %s sends only %s', (input, flag) => {
        const data = filled();
        data.set(input, '');
        const patch = planPatchFromFormData(plan(saved), data, controls);
        const flags = Object.keys(patch).filter((key) => key.startsWith('clear'));
        expect(flags).toEqual([flag]);
    });

    it('sends no flag for a value that was already empty', () => {
        const patch = planPatchFromFormData(plan(), form(), controls);
        expect(Object.keys(patch).filter((key) => key.startsWith('clear'))).toEqual([]);
    });

    it('sends no limit flag for an ACCOUNT plan, which has no limit fields', () => {
        const before = plan({ ...saved, scope: 'ACCOUNT', eventTypeKey: null });
        const patch = planPatchFromFormData(before, form(), controls);
        expect(patch.clearStorageBytes).toBeUndefined();
        expect(patch.clearMaxMembers).toBeUndefined();
    });

    it('lists an emptied limit as unlimited', () => {
        const data = filled();
        data.set('maxMembers', '');
        const before = plan(saved);
        const changes = planChangeSummary(before, planPatchFromFormData(before, data, controls), t);
        expect(changes).toContainEqual({ label: 'fields.maxMembers', before: '10', after: 'unlimited' });
    });
});
```

with

```ts
describe('planPatchFromFormData isGiftable', () => {
    it('sends the gift flag for an EVENT plan', () => {
        expect(planPatchFromFormData(plan(), form(), { visibility: 'LIVE', isGiftable: false, limits: {} }).isGiftable).toBe(false);
    });

    it('leaves it out for an ACCOUNT plan', () => {
        expect(
            planPatchFromFormData(plan({ scope: 'ACCOUNT', eventTypeKey: null }), form(), { visibility: 'LIVE', isGiftable: false, limits: {} }),
        ).not.toHaveProperty('isGiftable');
    });
});

describe('planPatchFromFormData clear flags', () => {
    const controls = { visibility: 'LIVE', isGiftable: true, limits: { storageBytes: 1024, maxMembers: 10 } } as const;
    const saved = {
        storageBytes: 1024,
        maxMembers: 10,
        discountPercent: 20,
        discountStartsAt: '2026-01-01T00:00:00.000Z',
        discountEndsAt: '2026-02-01T00:00:00.000Z',
    };
    const filled = () => {
        const data = form();
        data.set('discountPercent', '20');
        data.set('discountStartsAt', '2026-01-01T00:00');
        data.set('discountEndsAt', '2026-02-01T00:00');
        return data;
    };
    const flagsOf = (patch: object) => Object.keys(patch).filter((key) => key.startsWith('clear'));

    it.each([
        ['discountPercent', 'clearDiscountPercent'],
        ['discountStartsAt', 'clearDiscountStartsAt'],
        ['discountEndsAt', 'clearDiscountEndsAt'],
    ] as const)('emptying %s sends only %s', (input, flag) => {
        const data = filled();
        data.set(input, '');
        expect(flagsOf(planPatchFromFormData(plan(saved), data, controls))).toEqual([flag]);
    });

    it.each([
        ['storageBytes', 'clearStorageBytes'],
        ['maxMembers', 'clearMaxMembers'],
    ] as const)('picking Unlimited for %s sends only %s', (limit, flag) => {
        const limits = { ...controls.limits, [limit]: null };
        expect(flagsOf(planPatchFromFormData(plan(saved), filled(), { ...controls, limits }))).toEqual([flag]);
    });

    it('sends no flag for a value that was already empty', () => {
        const limits = { storageBytes: null, maxMembers: null };
        expect(flagsOf(planPatchFromFormData(plan(), form(), { ...controls, limits }))).toEqual([]);
    });

    it('sends no limit flag for an ACCOUNT plan, which has no limits', () => {
        const before = plan({ ...saved, scope: 'ACCOUNT', eventTypeKey: null });
        const patch = planPatchFromFormData(before, form(), { ...controls, limits: { storageBytes: null, maxMembers: null } });
        expect(patch.clearStorageBytes).toBeUndefined();
        expect(patch.clearMaxMembers).toBeUndefined();
    });

    it('lists a limit set to Unlimited', () => {
        const before = plan(saved);
        const patch = planPatchFromFormData(before, filled(), { ...controls, limits: { storageBytes: 1024, maxMembers: null } });
        expect(planChangeSummary(before, patch, t)).toContainEqual({ label: 'fields.maxMembers', before: '10', after: 'unlimited' });
    });

    it('neither clears nor lists a limit that is not sent', () => {
        const before = plan(saved);
        const patch = planPatchFromFormData(before, filled(), { ...controls, limits: {} });
        const labels = planChangeSummary(before, patch, t).map((change) => change.label);
        expect(flagsOf(patch)).toEqual([]);
        expect(labels).not.toContain('fields.storage');
        expect(labels).not.toContain('fields.maxMembers');
    });
});
```

In the same file, lines 115-117, replace

```ts
describe('planChangeSummary fields that cannot be emptied', () => {
    const controls = { visibility: 'LIVE', isGiftable: true } as const;
    const labels = (before: PlanTierResponseDto, data: FormData) =>
```

with

```ts
describe('planChangeSummary fields that cannot be emptied', () => {
    const controls = { visibility: 'LIVE', isGiftable: true, limits: {} } as const;
    const labels = (before: PlanTierResponseDto, data: FormData) =>
```

In the same file, lines 230-231, replace

```ts
describe('planPatchFromFormData clearing optional text', () => {
    const controls = { visibility: 'LIVE', isGiftable: true } as const;
```

with

```ts
describe('planPatchFromFormData clearing optional text', () => {
    const controls = { visibility: 'LIVE', isGiftable: true, limits: {} } as const;
```

In the same file, lines 268-275, replace

```ts
    it('lists a changed gift flag', () => {
        const patch = planPatchFromFormData(plan(), form(), { visibility: 'LIVE', isGiftable: false });
        expect(planChangeSummary(plan(), patch, t)).toContainEqual({ label: 'fields.isGiftable', before: 'Enabled', after: 'Disabled' });
    });

    it('lists nothing when it is unchanged', () => {
        const patch = planPatchFromFormData(plan(), form(), { visibility: 'LIVE', isGiftable: true });
        expect(planChangeSummary(plan(), patch, t).map((change) => change.label)).not.toContain('fields.isGiftable');
```

with

```ts
    it('lists a changed gift flag', () => {
        const patch = planPatchFromFormData(plan(), form(), { visibility: 'LIVE', isGiftable: false, limits: {} });
        expect(planChangeSummary(plan(), patch, t)).toContainEqual({ label: 'fields.isGiftable', before: 'Enabled', after: 'Disabled' });
    });

    it('lists nothing when it is unchanged', () => {
        const patch = planPatchFromFormData(plan(), form(), { visibility: 'LIVE', isGiftable: true, limits: {} });
        expect(planChangeSummary(plan(), patch, t).map((change) => change.label)).not.toContain('fields.isGiftable');
```

Create `hooks/usePlanEditorState.test.tsx`:

```tsx
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { usePlanEditorState } from '@/hooks/usePlanEditorState';
import { planLimitsOf } from '@/lib/adminPlanLimits';
import type { PlanTierResponseDto } from '@/lib/api/types';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

function editorOf(plan: PlanTierResponseDto) {
    const { result } = renderHook(() => usePlanEditorState({ plan, modules: [], eventTypes: [], scope: 'EVENT' }));
    // The fields that live in the form itself.
    const form = document.createElement('form');
    form.innerHTML = '<input name="name"><input name="priceCurrency">';
    form.querySelectorAll('input')[0].value = plan.name;
    form.querySelectorAll('input')[1].value = plan.priceCurrency ?? '';
    result.current.formRef.current = form;
    return result;
}

describe('usePlanEditorState', () => {
    const plan = eventPlanFixture({ storageBytes: 5 * 1024 ** 3, maxMembers: 80, moduleKeys: ['posts'] });

    it('counts a changed limit, and forgets it when it is put back', () => {
        const result = editorOf(plan);
        const saved = planLimitsOf(plan);

        act(() => result.current.handleLimitsChange({ ...saved, members: { limited: false, amount: '' } }));
        expect(result.current.changeCount).toBe(1);
        expect(result.current.controls.limits).toEqual({ storageBytes: 5 * 1024 ** 3, maxMembers: null });

        act(() => result.current.handleLimitsChange(saved));
        expect(result.current.changeCount).toBe(0);
    });

    it('does not count a limit with no number yet', () => {
        const result = editorOf(plan);
        const { storage, members } = planLimitsOf(plan);
        act(() => result.current.handleLimitsChange({ members, storage: { ...storage, amount: '' } }));
        expect(result.current.changeCount).toBe(0);
    });

    it('adds up changes from the form, the switches and the limits', () => {
        const result = editorOf(plan);
        const { storage, members } = planLimitsOf(plan);
        act(() => result.current.handleGiftableChange(true));
        act(() => result.current.handleLimitsChange({ members, storage: { ...storage, amount: '10' } }));
        expect(result.current.changeCount).toBe(2);
        expect(result.current.canSave).toBe(true);

        act(() => result.current.resetChanges());
        expect(result.current.changeCount).toBe(0);
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run lib/adminPlanEditor.test.ts hooks/usePlanEditorState.test.tsx`
Expected: the "picking Unlimited" tests fail (two clear flags where one is expected, because the function still reads the
form's fields), so do the ones after them, and the hook tests fail on `handleLimitsChange is not a function`.

- [ ] **Step 3: Write the code**

In `lib/adminPlanEditor.ts`, lines 2-6, replace

```ts
import { localInputToInstant, priceInputToMinor, storageInputToBytes } from '@/lib/adminPlanForm';
import { emptyToNull, numberOrNull } from '@/lib/adminUtils';
import type { Visibility } from '@/lib/adminVisibility';
import { visibilityFlags } from '@/lib/adminVisibility';
import type { BillingPeriod, PlanTierPatchDto, PlanTierResponseDto } from '@/lib/api/types';
```

with

```ts
import { localInputToInstant, priceInputToMinor } from '@/lib/adminPlanForm';
import type { PlanLimitValues } from '@/lib/adminPlanLimits';
import { emptyToNull, numberOrNull } from '@/lib/adminUtils';
import type { Visibility } from '@/lib/adminVisibility';
import { visibilityFlags } from '@/lib/adminVisibility';
import type { BillingPeriod, PlanTierPatchDto, PlanTierResponseDto } from '@/lib/api/types';
```

In the same file, lines 45-46, replace

```ts
// The form's controls that live in state rather than in FormData.
export type PlanEditorControls = { visibility: Visibility; isGiftable: boolean };
```

with

```ts
// The form's controls that live in state rather than in FormData.
export type PlanEditorControls = { visibility: Visibility; isGiftable: boolean; limits: PlanLimitValues };
```

In the same file, lines 53-73, replace

```ts
export function planPatchFromFormData(
    plan: PlanTierResponseDto,
    formData: FormData,
    { visibility, isGiftable }: PlanEditorControls,
): PlanTierPatchDto {
    const flags = visibilityFlags(visibility);
    const values: PlanTierPatchDto = {
        name: String(formData.get('name') ?? '').trim(),
        description: clearableText(formData.get('description'), plan.description),
        isPublic: flags.isPublic,
        isAssignable: flags.isAssignable,
        // An EVENT plan is priced by its durations, so it never sends a price of
        // its own; the server refuses one with 400 INVALID_PLAN_TIER_SCOPE.
        ...(plan.scope === 'EVENT'
            ? {
                  storageBytes: storageInputToBytes(formData.get('storageAmount'), formData.get('storageUnit')),
                  maxMembers: numberOrNull(formData.get('maxMembers')),
                  // Gifting only means anything on an EVENT plan.
                  isGiftable,
              }
            : { priceAmountMinor: priceInputToMinor(formData.get('price')) }),
```

with

```ts
export function planPatchFromFormData(
    plan: PlanTierResponseDto,
    formData: FormData,
    { visibility, isGiftable, limits }: PlanEditorControls,
): PlanTierPatchDto {
    const flags = visibilityFlags(visibility);
    const values: PlanTierPatchDto = {
        name: String(formData.get('name') ?? '').trim(),
        description: clearableText(formData.get('description'), plan.description),
        isPublic: flags.isPublic,
        isAssignable: flags.isAssignable,
        // An EVENT plan is priced by its durations, so it never sends a price of
        // its own; the server refuses one with 400 INVALID_PLAN_TIER_SCOPE.
        // Limits and gifting only mean anything on an EVENT plan.
        ...(plan.scope === 'EVENT' ? { ...limits, isGiftable } : { priceAmountMinor: priceInputToMinor(formData.get('price')) }),
```

In the same file, lines 84-90, replace

```ts
// The server reads a null as "leave it", so emptying a saved value needs its flag. Each flag goes
// only when set, because the server refuses a property it does not know.
function planClearFlags(plan: PlanTierResponseDto, values: PlanTierPatchDto): PlanTierPatchDto {
    const emptied = (current: unknown, next: unknown) => (current ?? null) !== null && (next ?? null) === null;
    return {
        ...(plan.scope === 'EVENT' && emptied(plan.storageBytes, values.storageBytes) && { clearStorageBytes: true }),
        ...(plan.scope === 'EVENT' && emptied(plan.maxMembers, values.maxMembers) && { clearMaxMembers: true }),
```

with

```ts
// The server reads a null as "leave it", so emptying a saved value needs its flag. Each flag goes
// only when set, because the server refuses a property it does not know. A limit that isn't sent
// (undefined) isn't emptied either.
function planClearFlags(plan: PlanTierResponseDto, values: PlanTierPatchDto): PlanTierPatchDto {
    const emptied = (current: unknown, next: unknown) => (current ?? null) !== null && (next ?? null) === null;
    return {
        ...(plan.storageBytes !== null && values.storageBytes === null && { clearStorageBytes: true }),
        ...(plan.maxMembers !== null && values.maxMembers === null && { clearMaxMembers: true }),
```

In the same file, lines 151-152, replace

```ts
        add(t('fields.storage'), storageLabel(plan.storageBytes), storageLabel(patch.storageBytes ?? null));
        add(t('fields.maxMembers'), countLabel(plan.maxMembers), countLabel(patch.maxMembers ?? null));
```

with

```ts
        if (patch.storageBytes !== undefined) add(t('fields.storage'), storageLabel(plan.storageBytes), storageLabel(patch.storageBytes));
        if (patch.maxMembers !== undefined) add(t('fields.maxMembers'), countLabel(plan.maxMembers), countLabel(patch.maxMembers));
```

In `hooks/usePlanEditorState.ts`, lines 3-8, replace

```ts
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';

import { planChangeSummary, type PlanEditorControls, planPatchFromFormData, type UnlockDraft } from '@/lib/adminPlanEditor';
import { type Visibility, visibilityOf } from '@/lib/adminVisibility';
import type { PlanTierResponseDto, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
```

with

```ts
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';

import { planChangeSummary, type PlanEditorControls, planPatchFromFormData, type UnlockDraft } from '@/lib/adminPlanEditor';
import { editedLimitValues, type PlanLimitsDraft, planLimitsOf } from '@/lib/adminPlanLimits';
import { type Visibility, visibilityOf } from '@/lib/adminVisibility';
import type { PlanTierResponseDto, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
```

In the same file, lines 21-23, replace

```ts
    const [isGiftable, setIsGiftable] = useState(plan.isGiftable);
    const [planChangeCount, setPlanChangeCount] = useState(0);
    const [unlockDraft, setUnlockDraft] = useState<UnlockDraft | null>(null);
```

with

```ts
    const [isGiftable, setIsGiftable] = useState(plan.isGiftable);
    const [limits, setLimits] = useState<PlanLimitsDraft>(() => planLimitsOf(plan));
    // What the form held when it last changed. null: nothing to save.
    const [formData, setFormData] = useState<FormData | null>(null);
    const [unlockDraft, setUnlockDraft] = useState<UnlockDraft | null>(null);
```

In the same file, lines 29-47, replace

```ts
    function recomputePlanChanges(controls: PlanEditorControls) {
        if (!formRef.current) return;
        const patch = planPatchFromFormData(plan, new FormData(formRef.current), controls);
        setPlanChangeCount(planChangeSummary(plan, patch, t).length);
    }

    function handleFormChange() {
        recomputePlanChanges({ visibility, isGiftable });
    }

    function handleVisibilityChange(next: Visibility) {
        setVisibility(next);
        recomputePlanChanges({ visibility: next, isGiftable });
    }

    function handleGiftableChange(next: boolean) {
        setIsGiftable(next);
        recomputePlanChanges({ visibility, isGiftable: next });
    }
```

with

```ts
    const controls = useMemo<PlanEditorControls>(
        () => ({ visibility, isGiftable, limits: editedLimitValues(plan, limits) }),
        [isGiftable, limits, plan, visibility],
    );
    const planChangeCount = useMemo(
        () => (formData ? planChangeSummary(plan, planPatchFromFormData(plan, formData, controls), t).length : 0),
        [controls, formData, plan, t],
    );

    function handleFormChange() {
        if (formRef.current) setFormData(new FormData(formRef.current));
    }

    function handleVisibilityChange(next: Visibility) {
        setVisibility(next);
        handleFormChange();
    }

    function handleGiftableChange(next: boolean) {
        setIsGiftable(next);
        handleFormChange();
    }

    function handleLimitsChange(next: PlanLimitsDraft) {
        setLimits(next);
        handleFormChange();
    }

    function resetChanges() {
        setFormData(null);
    }
```

In the same file, lines 53-56, replace

```ts
        isGiftable,
        planChangeCount,
        setPlanChangeCount,
        unlockDraft,
```

with

```ts
        isGiftable,
        limits,
        controls,
        resetChanges,
        unlockDraft,
```

In the same file, lines 63-66, replace

```ts
        handleFormChange,
        handleVisibilityChange,
        handleGiftableChange,
    };
```

with

```ts
        handleFormChange,
        handleVisibilityChange,
        handleGiftableChange,
        handleLimitsChange,
    };
```

In `hooks/usePlanEditorCard.ts`, line 134, replace

```ts
        editor.setPlanChangeCount(0);
```

with

```ts
        editor.resetChanges();
```

In the same file, lines 148-151, replace

```ts
        const patch = planPatchFromFormData(plan, new FormData(event.currentTarget), {
            visibility: editor.visibility,
            isGiftable: editor.isGiftable,
        });
```

with

```ts
        const patch = planPatchFromFormData(plan, new FormData(event.currentTarget), editor.controls);
```

In the same file, lines 174-176, replace

```ts
        visibility: editor.visibility,
        isGiftable: editor.isGiftable,
        handleGiftableChange: editor.handleGiftableChange,
```

with

```ts
        visibility: editor.visibility,
        isGiftable: editor.isGiftable,
        handleGiftableChange: editor.handleGiftableChange,
        limits: editor.limits,
        handleLimitsChange: editor.handleLimitsChange,
```

In `components/admin/PlanEditorLimitsSection.tsx`, lines 3-51, replace

```tsx
import { useTranslations } from 'next-intl';

import { AdminField, adminInputClass } from '@/components/admin/AdminField';
import { STORAGE_UNITS, storageBytesToInput } from '@/lib/adminPlanForm';
import type { PlanTierResponseDto } from '@/lib/api/types';

export function PlanEditorLimitsSection({ id, plan }: { id: string; plan: PlanTierResponseDto }) {
    const t = useTranslations('AdminPage');
    const storageInput = storageBytesToInput(plan.storageBytes);

    return (
        <section id={id} className="scroll-mt-14 pt-6">
            {/* Limits */}
            <h4 className="mb-1 text-sm font-bold text-ink">{t('plans.sections.limits')}</h4>
            <p className="mb-4 max-w-2xl text-sm leading-6 text-ink-muted">{t('plans.sections.limitsHint')}</p>
            <div className="grid grid-cols-[minmax(0,1fr)_5rem_minmax(0,1fr)] gap-3">
                <AdminField label={t('fields.storage')} optional>
                    <input
                        name="storageAmount"
                        type="number"
                        min={0}
                        step="0.01"
                        defaultValue={storageInput.amount}
                        placeholder={t('fields.blankUnlimited')}
                        className={adminInputClass()}
                    />
                </AdminField>
                <AdminField label={t('fields.unit')}>
                    <select name="storageUnit" defaultValue={storageInput.unit} className={adminInputClass()}>
                        {STORAGE_UNITS.map((unit) => (
                            <option key={unit} value={unit}>
                                {unit}
                            </option>
                        ))}
                    </select>
                </AdminField>
                <AdminField label={t('fields.maxMembers')} optional>
                    <input
                        name="maxMembers"
                        type="number"
                        min={0}
                        defaultValue={plan.maxMembers ?? ''}
                        placeholder={t('fields.blankUnlimited')}
                        className={adminInputClass()}
                    />
                </AdminField>
            </div>
        </section>
    );
```

with

```tsx
import { useTranslations } from 'next-intl';

import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import type { PlanLimitsDraft } from '@/lib/adminPlanLimits';

export function PlanEditorLimitsSection({
    id,
    limits,
    takesGuests,
    onLimitsChangeAction,
}: {
    id: string;
    limits: PlanLimitsDraft;
    takesGuests: boolean;
    onLimitsChangeAction: (next: PlanLimitsDraft) => void;
}) {
    const t = useTranslations('AdminPage');

    return (
        <section id={id} className="scroll-mt-14 pt-6">
            {/* Limits */}
            <h4 className="mb-1 text-sm font-bold text-ink">{t('plans.sections.limits')}</h4>
            <p className="mb-4 max-w-2xl text-sm leading-6 text-ink-muted">{t('plans.sections.limitsHint')}</p>
            <PlanLimitFields limits={limits} takesGuests={takesGuests} onChangeAction={onLimitsChangeAction} />
        </section>
    );
```

In `components/admin/PlanEditorCard.tsx`, line 54, replace

```tsx
                        <PlanEditorLimitsSection id={`${editorId}-limits`} plan={plan} />
```

with

```tsx
                        <PlanEditorLimitsSection
                            id={`${editorId}-limits`}
                            limits={editor.limits}
                            takesGuests={plan.moduleKeys.includes('posts')}
                            onLimitsChangeAction={editor.handleLimitsChange}
                        />
```

`plans.sections.limitsHint` stays as it is here. Its first sentence no longer fits: E10's step 6 drops it.

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run lib/adminPlanEditor.test.ts hooks/usePlanEditorState.test.tsx && npx tsc --noEmit`
Expected: every test passes, no type errors.

- [ ] **Step 5: Commit**

```bash
git add lib/adminPlanEditor.ts lib/adminPlanEditor.test.ts hooks/usePlanEditorState.ts hooks/usePlanEditorState.test.tsx hooks/usePlanEditorCard.ts components/admin/PlanEditorLimitsSection.tsx components/admin/PlanEditorCard.tsx
git commit -m "Pick a plan's limits in its editor" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E6: Problems and notices in the plan editor

A plan on sale that has a problem stays on sale, and its editor says what is wrong, at the top. The notices of the saved plan show
under it. The confirmation shows the notices of the plan as the save would leave it, with the paid events line when it applies.

**Files:**
- Modify: `lib/adminPlanEditor.ts:23-27, 97`
- Modify: `hooks/usePlanEditorCard.ts:11-15, 95, 152-158, 178-179`
- Modify: `components/admin/PlanEditorCard.tsx:15-16, 34-37`
- Modify: `components/admin/PlanSaveSummary.tsx:1-3, 19-26`
- Test: `lib/adminPlanEditor.test.ts`, `hooks/usePlanEditorCard.test.tsx`

Needs E2, E3, E5.

- [ ] **Step 1: Write the failing tests**

In `lib/adminPlanEditor.test.ts`, line 4, replace

```ts
import { billingPeriodOptions, planChangeSummary, planPatchFromFormData, planSaveWarnings } from '@/lib/adminPlanEditor';
```

with

```ts
import { billingPeriodOptions, planAfterPatch, planChangeSummary, planPatchFromFormData, planSaveWarnings } from '@/lib/adminPlanEditor';
```

In the same file, lines 46-48, replace

```ts
const t = (key: string) => key;

describe('planPatchFromFormData isGiftable', () => {
```

with

```ts
const t = (key: string) => key;

describe('planAfterPatch', () => {
    const before = plan({ priceCurrency: 'EUR', storageBytes: 1024, maxMembers: 10 });

    it('takes the new values, and null for a limit set to Unlimited', () => {
        const patch = { name: 'Plus', isPublic: false, priceCurrency: 'USD', storageBytes: 512, maxMembers: null, clearMaxMembers: true };
        expect(planAfterPatch(before, patch)).toEqual({
            ...before,
            name: 'Plus',
            isPublic: false,
            priceCurrency: 'USD',
            storageBytes: 512,
            maxMembers: null,
        });
    });

    it('keeps what the patch leaves out', () => {
        expect(planAfterPatch(before, { priceCurrency: null })).toEqual(before);
    });
});

describe('planPatchFromFormData isGiftable', () => {
```

Create `hooks/usePlanEditorCard.test.tsx`:

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { usePlanEditorCard } from '@/hooks/usePlanEditorCard';
import type { PlanProblemDto, PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const updatePlan = vi.hoisted(() => ({ mutateAsync: vi.fn(), mutation: { error: null, isPending: false, reset: vi.fn() } }));
const idle = vi.hoisted(() => ({ mutateAsync: vi.fn(), mutation: { error: null, isPending: false } }));

vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn(), useUpdate: () => updatePlan, useDelete: () => idle }));
vi.mock('@/hooks/useScrollSpy', () => ({ useScrollSpy: () => null }));
vi.mock('@/hooks/usePlanDurationsEditor', () => ({ usePlanDurationsEditor: () => ({}) }));
vi.mock('@/hooks/usePlanEditorUnlocks', () => ({ usePlanEditorUnlocks: () => ({ createPaidService: idle, updatePaidService: idle }) }));

const text = messages.AdminPage.plans;

const modules: PlatformModuleResponseDto[] = ['posts', 'gallery', 'wishbook'].map((moduleKey, sortOrder) => ({
    id: moduleKey,
    moduleKey,
    name: moduleKey,
    description: null,
    isEnabled: true,
    sortOrder,
}));

const plan = eventPlanFixture({
    id: 'small',
    name: 'Small',
    moduleKeys: ['posts', 'wishbook'],
    maxMembers: 80,
    paidEventCount: 2,
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 2_900 })],
    extensionOptions: [extensionFixture()],
});
const dearer = eventPlanFixture({
    id: 'big',
    name: 'Big',
    moduleKeys: ['posts'],
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 9_900 })],
});

const onSavedAction = vi.fn();

function wrapper({ children }: { children: React.ReactNode }) {
    return (
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={messages}>
                {children}
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

function renderEditor(edited: PlanTierResponseDto = plan) {
    const eventPlans = [edited, dearer];
    const { result } = renderHook(
        () => usePlanEditorCard({ plan: edited, modules, eventTypes: [], paidServices: [], eventPlans, scope: 'EVENT', onSavedAction }),
        { wrapper },
    );
    const form = document.createElement('form');
    form.innerHTML = `<input name="name" value="${edited.name}"><input name="priceCurrency" value="EUR">`;
    result.current.formRef.current = form;
    const submit = () =>
        act(() => result.current.handleSubmit({ preventDefault: vi.fn(), currentTarget: form } as unknown as React.SubmitEvent<HTMLFormElement>));
    return { result, submit };
}

beforeEach(() => {
    updatePlan.mutateAsync.mockReset().mockResolvedValue({});
    onSavedAction.mockReset();
});

describe('usePlanEditorCard', () => {
    it('shows the notices of the saved plan', () => {
        const { result } = renderEditor();
        expect(result.current.noticeLines).toEqual(['No upgrade from Small to Big. Missing: Wishbook.']);
    });

    it('shows the saved problems, and leaves an empty Durations section to say so itself', () => {
        const none = { moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null };
        const problems: PlanProblemDto[] = [
            { ...none, code: 'NEEDS_POSTS', moduleKeys: ['stories'] },
            { ...none, code: 'NO_DURATION' },
        ];
        const needsPosts = "Guests can't use these without Posts: Stories.";
        expect(renderEditor().result.current.problemLines).toEqual([]);
        expect(renderEditor({ ...plan, problems }).result.current.problemLines).toEqual([needsPosts, text.durations.empty]);
        expect(renderEditor({ ...plan, problems, initialOptions: [] }).result.current.problemLines).toEqual([needsPosts]);
    });

    it('measures the notices in the confirmation against the plan as the save would leave it', () => {
        const { result, submit } = renderEditor();
        act(() => result.current.handleVisibilityChange('HIDDEN'));
        act(() => result.current.handleLimitsChange({ ...result.current.limits, members: { limited: true, amount: '50' } }));
        submit();
        // Hidden, it has no upgrades to lose. Fewer members reach the events that have paid.
        expect(result.current.pendingSave?.notices).toEqual(['This also changes 2 paid events.']);
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run lib/adminPlanEditor.test.ts hooks/usePlanEditorCard.test.tsx`
Expected: `planAfterPatch is not a function`; the hook's `noticeLines`, `problemLines` and `pendingSave.notices` are `undefined`.

- [ ] **Step 3: Write the code**

In `lib/adminPlanEditor.ts`, lines 23-27, replace

```ts
    memberships: PlanMembershipChange[];
    warnings: string[];
    // Non-null only when that list actually changed, so the save skips the call otherwise.
    moduleKeys: string[] | null;
};
```

with

```ts
    memberships: PlanMembershipChange[];
    warnings: string[];
    // About the plan as the save would leave it (lib/planNotices.ts).
    notices: string[];
    // Non-null only when that list actually changed, so the save skips the call otherwise.
    moduleKeys: string[] | null;
};
```

In the same file, lines 97-99, replace

```ts
// Promotion consequences the field list alone does not show. The values are the plan as it will be
// after this save, and the promotion window reads the same way the server's does.
export function planSaveWarnings(plan: PlanTierResponseDto, patch: PlanTierPatchDto, t: PlanEditorTranslate, now = new Date()): string[] {
```

with

```ts
// The plan as a save would leave it, in the fields its notices read.
export function planAfterPatch(plan: PlanTierResponseDto, patch: PlanTierPatchDto): PlanTierResponseDto {
    return {
        ...plan,
        name: patch.name ?? plan.name,
        isPublic: patch.isPublic ?? plan.isPublic,
        isAssignable: patch.isAssignable ?? plan.isAssignable,
        priceCurrency: patch.priceCurrency ?? plan.priceCurrency,
        // A null limit is Unlimited; its clear flag goes with it.
        storageBytes: patch.storageBytes === undefined ? plan.storageBytes : patch.storageBytes,
        maxMembers: patch.maxMembers === undefined ? plan.maxMembers : patch.maxMembers,
    };
}

// Promotion consequences the field list alone does not show. The values are the plan as it will be
// after this save, and the promotion window reads the same way the server's does.
export function planSaveWarnings(plan: PlanTierResponseDto, patch: PlanTierPatchDto, t: PlanEditorTranslate, now = new Date()): string[] {
```

In `hooks/usePlanEditorCard.ts`, lines 11-15, replace

```ts
import { usePlanDurationsEditor } from '@/hooks/usePlanDurationsEditor';
import { usePlanEditorState } from '@/hooks/usePlanEditorState';
import { usePlanEditorUnlocks } from '@/hooks/usePlanEditorUnlocks';
import { useScrollSpy } from '@/hooks/useScrollSpy';
import { type PendingPlanSave, planChangeSummary, planPatchFromFormData, planSaveWarnings } from '@/lib/adminPlanEditor';
```

with

```ts
import { usePlanDurationsEditor } from '@/hooks/usePlanDurationsEditor';
import { usePlanEditorState } from '@/hooks/usePlanEditorState';
import { usePlanEditorUnlocks } from '@/hooks/usePlanEditorUnlocks';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import { usePlanProblemText } from '@/hooks/usePlanProblemText';
import { useScrollSpy } from '@/hooks/useScrollSpy';
import { type PendingPlanSave, planAfterPatch, planChangeSummary, planPatchFromFormData, planSaveWarnings } from '@/lib/adminPlanEditor';
```

In the same file, lines 95-96, replace

```ts
    const error =
        updatePlan.mutation.error ??
```

with

```ts
    const { problemLines } = usePlanProblemText();
    const { noticeLines, saveNoticeLines } = usePlanNoticeLines(eventPlans, modules);
    // With no lengths at all, the Durations section says so itself.
    const problems = (plan.problems ?? []).filter((problem) => problem.code !== 'NO_DURATION' || plan.initialOptions.length > 0);

    const error =
        updatePlan.mutation.error ??
```

In the same file, lines 152-158, replace

```ts
        setPendingSave({
            patch,
            changes: planChangeSummary(plan, patch, t),
            memberships: [],
            warnings: planSaveWarnings(plan, patch, t),
            moduleKeys: null,
        });
```

with

```ts
        setPendingSave({
            patch,
            changes: planChangeSummary(plan, patch, t),
            memberships: [],
            warnings: planSaveWarnings(plan, patch, t),
            notices: saveNoticeLines(plan, planAfterPatch(plan, patch)),
            moduleKeys: null,
        });
```

In the same file, lines 178-179, replace

```ts
        unlockDraft: editor.unlockDraft,
        error,
```

with

```ts
        unlockDraft: editor.unlockDraft,
        problemLines: problemLines(problems),
        noticeLines: noticeLines(plan),
        error,
```

In `components/admin/PlanEditorCard.tsx`, lines 14-16, replace

```tsx
import { PlanEditorPricingSection } from '@/components/admin/PlanEditorPricingSection';
import { PlanSaveSummary } from '@/components/admin/PlanSaveSummary';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
```

with

```tsx
import { PlanEditorPricingSection } from '@/components/admin/PlanEditorPricingSection';
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { PlanSaveSummary } from '@/components/admin/PlanSaveSummary';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
```

In the same file, lines 34-35, replace

```tsx
                <div className="min-w-0">
                    {/* Form */}
```

with

```tsx
                <div className="min-w-0">
                    {/* Problems and notices */}
                    <div className="space-y-2">
                        <PlanProblemList lines={editor.problemLines} />
                        <PlanNotices lines={editor.noticeLines} />
                    </div>

                    {/* Form */}
```

In `components/admin/PlanSaveSummary.tsx`, lines 1-3, replace

```tsx
import { useTranslations } from 'next-intl';

import type { PendingPlanSave } from '@/lib/adminPlanEditor';
```

with

```tsx
import { useTranslations } from 'next-intl';

import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import type { PendingPlanSave } from '@/lib/adminPlanEditor';
```

In the same file, lines 24-26, replace

```tsx
            ))}

            {/* Fields */}
```

with

```tsx
            ))}

            {/* Notices */}
            <PlanNotices lines={pendingSave.notices} />

            {/* Fields */}
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run lib/adminPlanEditor.test.ts hooks/usePlanEditorCard.test.tsx && npx tsc --noEmit`
Expected: every test passes, no type errors.

- [ ] **Step 5: Commit**

```bash
git add lib/adminPlanEditor.ts lib/adminPlanEditor.test.ts hooks/usePlanEditorCard.ts hooks/usePlanEditorCard.test.tsx components/admin/PlanEditorCard.tsx components/admin/PlanSaveSummary.tsx
git commit -m "Show a plan's problems and notices in its editor" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E7: Refusals in the plan editor and the length editors

A refused save keeps its confirmation open and says why in it. Today the reason lands under the form, behind the dialog. The
durations editor and the extension drawer swap their error line for the shared one.

**Files:**
- Modify: `hooks/usePlanEditorCard.ts:95-99, 129-137, 145-147`
- Modify: `components/admin/PlanEditorCard.tsx:13-18, 85-86, 115`
- Modify: `components/admin/PlanEditorDurationsSection.tsx:8-10, 77-78`
- Modify: `components/admin/ExtensionDrawer.tsx:8-12, 140-141`
- Test: `hooks/usePlanEditorCard.test.tsx`

Needs E2, E6.

- [ ] **Step 1: Write the failing test**

In `hooks/usePlanEditorCard.test.tsx` (made in E6), replace its last test

```tsx
        // Hidden, it has no upgrades to lose. Fewer members reach the events that have paid.
        expect(result.current.pendingSave?.notices).toEqual(['This also changes 2 paid events.']);
    });
});
```

with

```tsx
        // Hidden, it has no upgrades to lose. Fewer members reach the events that have paid.
        expect(result.current.pendingSave?.notices).toEqual(['This also changes 2 paid events.']);
    });

    it('keeps the confirmation open when the save is refused', async () => {
        const { result, submit } = renderEditor();
        act(() => result.current.handleVisibilityChange('HIDDEN'));
        submit();
        // A new save starts without the last one's error.
        expect(updatePlan.mutation.reset).toHaveBeenCalled();

        updatePlan.mutateAsync.mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await result.current.handleSaveConfirm();
        });
        expect(result.current.pendingSave).not.toBeNull();
        expect(result.current.changeCount).toBeGreaterThan(0);
        expect(onSavedAction).not.toHaveBeenCalled();

        await act(async () => {
            await result.current.handleSaveConfirm();
        });
        expect(result.current.pendingSave).toBeNull();
        expect(onSavedAction).toHaveBeenCalledWith('Small');
    });
});
```

- [ ] **Step 2: Run it, see it fail**

Run: `npx vitest run hooks/usePlanEditorCard.test.tsx`
Expected: the new test fails: `reset` was never called.

- [ ] **Step 3: Write the code**

In `hooks/usePlanEditorCard.ts`, lines 127-133, replace

```ts
    // Module membership is edited in the grid, so one Save is just the plan
    // patch. The card is remounted on success, which resets the form.
    async function handleSaveConfirm() {
        if (!pendingSave) return;
        if (pendingSave.changes.length > 0) {
            await updatePlan.mutateAsync({ resource: 'plan-tiers', id: plan.id, values: pendingSave.patch });
        }
```

with

```ts
    // Module membership is edited in the grid, so one Save is just the plan
    // patch. The card is remounted on success, which resets the form.
    async function handleSaveConfirm() {
        if (!pendingSave) return;
        if (pendingSave.changes.length > 0) {
            try {
                await updatePlan.mutateAsync({ resource: 'plan-tiers', id: plan.id, values: pendingSave.patch });
            } catch {
                // The confirmation stays open and says why.
                return;
            }
        }
```

In the same file, lines 145-147, replace

```ts
    function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!editor.canSave) return;
```

with

```ts
    function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!editor.canSave) return;
        updatePlan.mutation.reset();
```

In `components/admin/PlanEditorCard.tsx`, lines 15-20 (as E6 left them), replace

```tsx
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { PlanSaveSummary } from '@/components/admin/PlanSaveSummary';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { usePlanEditorCard, type UsePlanEditorCardArgs } from '@/hooks/usePlanEditorCard';
import { adminErrorMessageKey, adminServerDetail } from '@/lib/adminUtils';
```

with

```tsx
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanProblemList } from '@/components/admin/plans/PlanProblemList';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { PlanSaveSummary } from '@/components/admin/PlanSaveSummary';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { usePlanEditorCard, type UsePlanEditorCardArgs } from '@/hooks/usePlanEditorCard';
```

In the same file, lines 85-86, replace

```tsx
                    {/* Error */}
                    {editor.error && <p className="mt-3 text-sm text-status-danger">{adminServerDetail(editor.error) ?? t(`errors.${adminErrorMessageKey(editor.error)}`)}</p>}
```

with

```tsx
                    {/* Error: an open confirmation shows its own */}
                    {!editor.pendingSave && <PlanRequestError error={editor.error} className="mt-3" />}
```

In the same file, line 115, replace

```tsx
                body={<PlanSaveSummary pendingSave={editor.pendingSave} />}
```

with

```tsx
                body={
                    <>
                        <PlanSaveSummary pendingSave={editor.pendingSave} />
                        <PlanRequestError error={editor.updatePlan.mutation.error} className="mt-4" />
                    </>
                }
```

In `components/admin/PlanEditorDurationsSection.tsx`, lines 8-10, replace

```tsx
import { PlanDurationRow } from '@/components/admin/PlanDurationRow';
import type { PlanDurationsEditor } from '@/hooks/usePlanDurationsEditor';
import { adminErrorMessageKey, adminServerDetail } from '@/lib/adminUtils';
```

with

```tsx
import { PlanDurationRow } from '@/components/admin/PlanDurationRow';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import type { PlanDurationsEditor } from '@/hooks/usePlanDurationsEditor';
```

In the same file, line 78, replace

```tsx
            {editor.error && <p className="mt-2 text-sm text-status-danger">{adminServerDetail(editor.error) ?? t(`errors.${adminErrorMessageKey(editor.error)}`)}</p>}
```

with

```tsx
            <PlanRequestError error={editor.error} className="mt-2" />
```

In `components/admin/ExtensionDrawer.tsx`, lines 8-12, replace

```tsx
import { ExtensionPlanPicker } from '@/components/admin/ExtensionPlanPicker';
import type { ExtensionDrawerState } from '@/hooks/useExtensionDrawer';
import type { LabeledExtensionPlanGroup } from '@/hooks/useExtensionPlanGroups';
import { MAX_DURATION_MONTHS, MIN_DURATION_MONTHS } from '@/lib/adminPlanDurations';
import { adminErrorMessageKey } from '@/lib/adminUtils';
```

with

```tsx
import { ExtensionPlanPicker } from '@/components/admin/ExtensionPlanPicker';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import type { ExtensionDrawerState } from '@/hooks/useExtensionDrawer';
import type { LabeledExtensionPlanGroup } from '@/hooks/useExtensionPlanGroups';
import { MAX_DURATION_MONTHS, MIN_DURATION_MONTHS } from '@/lib/adminPlanDurations';
```

In the same file, line 141, replace

```tsx
                {drawer.error && <p className="text-sm text-status-danger">{t(`errors.${adminErrorMessageKey(drawer.error)}`)}</p>}
```

with

```tsx
                <PlanRequestError error={drawer.error} />
```

- [ ] **Step 4: Run it, see it pass**

Run: `npx vitest run hooks/usePlanEditorCard.test.tsx hooks/useExtensionDrawer.test.tsx && npx tsc --noEmit`
Expected: every test passes, no type errors.

- [ ] **Step 5: Commit**

```bash
git add hooks/usePlanEditorCard.ts hooks/usePlanEditorCard.test.tsx components/admin/PlanEditorCard.tsx components/admin/PlanEditorDurationsSection.tsx components/admin/ExtensionDrawer.tsx
git commit -m "Say why a plan or a length was refused" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E8: Lengths that are never made twice

The new plan form already skips a length it has made when Create is pressed again. But a price changed in between was lost, and a
made length could still be given other months or taken out of the list. Now a new price is sent for it, and its months and its
remove button are locked: the server fixes the months, and a length can only be retired, in the plan editor.

**Files:**
- Modify: `hooks/usePlanCreateDurations.ts:6-23, 47-85`
- Modify: `components/admin/PlanCreateDurations.tsx:38-42, 55`
- Modify: `components/admin/PlanCreateForm.tsx:440`
- Test: `hooks/usePlanCreateDurations.test.tsx`

- [ ] **Step 1: Write the failing test**

Create `hooks/usePlanCreateDurations.test.tsx`:

```tsx
import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePlanCreateDurations } from '@/hooks/usePlanCreateDurations';

const createOption = vi.hoisted(() => vi.fn());
const updateOption = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/useAdminCoverageOptions', () => ({
    useCreateCoverageOption: () => ({ mutateAsync: createOption, isPending: false, error: null, reset: vi.fn() }),
    useUpdateCoverageOption: () => ({ mutateAsync: updateOption, isPending: false, error: null, reset: vi.fn() }),
}));

type Durations = { current: ReturnType<typeof usePlanCreateDurations> };

function type(durations: Durations, index: number, field: 'months' | 'price', value: string) {
    const { rowId } = durations.current.rows[index];
    act(() => durations.current.updateRow({ currentTarget: { dataset: { rowId, field }, value } } as unknown as React.ChangeEvent<HTMLInputElement>));
}

// Two lengths typed in: 6 months for 49 and 12 months for 79.
function twoLengths(): Durations {
    const { result } = renderHook(() => usePlanCreateDurations());
    act(() => result.current.addRow());
    type(result, 0, 'months', '6');
    type(result, 0, 'price', '49');
    type(result, 1, 'months', '12');
    type(result, 1, 'price', '79');
    return result;
}

beforeEach(() => {
    createOption.mockReset().mockImplementation(async ({ option }) => ({ id: `length-${option.months}`, ...option }));
    updateOption.mockReset().mockImplementation(async ({ optionId, patch }) => ({ id: optionId, ...patch }));
});

describe('usePlanCreateDurations', () => {
    it('makes every length, in the order typed', async () => {
        const durations = twoLengths();
        await act(() => durations.current.saveAll('plan-1'));
        expect(createOption.mock.calls.map(([call]) => call)).toEqual([
            { planTierId: 'plan-1', option: { kind: 'INITIAL', months: 6, priceAmountMinor: 4_900, sortOrder: 0 } },
            { planTierId: 'plan-1', option: { kind: 'INITIAL', months: 12, priceAmountMinor: 7_900, sortOrder: 1 } },
        ]);
    });

    it('makes only what is missing after a failure', async () => {
        const durations = twoLengths();
        createOption.mockImplementationOnce(async ({ option }) => ({ id: 'length-6', ...option })).mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await expect(durations.current.saveAll('plan-1')).rejects.toThrow('refused');
        });
        expect(durations.current.rows.map((row) => row.isCreated)).toEqual([true, false]);

        createOption.mockClear();
        await act(() => durations.current.saveAll('plan-1'));
        expect(createOption.mock.calls.map(([call]) => call.option.months)).toEqual([12]);
        expect(updateOption).not.toHaveBeenCalled();
    });

    it('sends a new price for a length it has made, once', async () => {
        const durations = twoLengths();
        await act(() => durations.current.saveAll('plan-1'));
        createOption.mockClear();

        type(durations, 0, 'price', '59');
        await act(() => durations.current.saveAll('plan-1'));
        await act(() => durations.current.saveAll('plan-1'));
        expect(createOption).not.toHaveBeenCalled();
        expect(updateOption.mock.calls.map(([call]) => call)).toEqual([
            { planTierId: 'plan-1', optionId: 'length-6', patch: { priceAmountMinor: 5_900 } },
        ]);
    });

    it('starts over after a reset', async () => {
        const durations = twoLengths();
        await act(() => durations.current.saveAll('plan-1'));
        act(() => durations.current.reset());
        expect(durations.current.rows).toMatchObject([{ months: '', price: '', isCreated: false }]);
    });
});
```

- [ ] **Step 2: Run it, see it fail**

Run: `npx vitest run hooks/usePlanCreateDurations.test.tsx`
Expected: `durations.current.saveAll is not a function`.

- [ ] **Step 3: Write the code**

In `hooks/usePlanCreateDurations.ts`, lines 6-23, replace

```ts
import { useCreateCoverageOption } from '@/hooks/useAdminCoverageOptions';
import { parseDurationMonths, parseDurationPrice } from '@/lib/adminPlanDurations';

type DurationRow = { rowId: string; months: string; price: string };

function makeRow(): DurationRow {
    return { rowId: Math.random().toString(36).slice(2), months: '', price: '' };
}

// The durations typed into the create-plan drawer. A new EVENT plan is not on
// sale until it has one, so the drawer requires at least one and creates them
// right after the plan itself.
export function usePlanCreateDurations() {
    const createOption = useCreateCoverageOption();
    const [rows, setRows] = useState<DurationRow[]>(() => [makeRow()]);
    // Rows already created on the server, so a retry after a partial failure
    // doesn't send them twice (the second would be a 409 duplicate).
    const [createdRowIds, setCreatedRowIds] = useState<Set<string>>(() => new Set());
```

with

```ts
import { useCreateCoverageOption, useUpdateCoverageOption } from '@/hooks/useAdminCoverageOptions';
import { parseDurationMonths, parseDurationPrice } from '@/lib/adminPlanDurations';
import type { CoverageOptionResponseDto } from '@/lib/api/types';

type DurationRow = { rowId: string; months: string; price: string };

function makeRow(): DurationRow {
    return { rowId: Math.random().toString(36).slice(2), months: '', price: '' };
}

// The durations typed into the create-plan drawer. A new EVENT plan is not on
// sale until it has one, so the drawer requires at least one and creates them
// right after the plan itself.
export function usePlanCreateDurations() {
    const createOption = useCreateCoverageOption();
    const updateOption = useUpdateCoverageOption();
    const [rows, setRows] = useState<DurationRow[]>(() => [makeRow()]);
    // What each row became on the server, so a retry after a partial failure
    // doesn't send it twice (the second would be a 409 duplicate).
    const [created, setCreated] = useState<Record<string, CoverageOptionResponseDto>>({});
```

In the same file, lines 47-83, replace

```ts
    // Sequential so a failure stops at the row that failed and the order the
    // admin typed becomes the display order.
    async function createAll(planTierId: string) {
        for (const [index, row] of rows.entries()) {
            if (createdRowIds.has(row.rowId)) continue;
            await createOption.mutateAsync({
                planTierId,
                option: {
                    kind: 'INITIAL',
                    months: parseDurationMonths(row.months) ?? 0,
                    priceAmountMinor: parseDurationPrice(row.price) ?? 0,
                    sortOrder: index,
                },
            });
            setCreatedRowIds((current) => new Set(current).add(row.rowId));
        }
    }

    function reset() {
        setRows([makeRow()]);
        setCreatedRowIds(new Set());
        createOption.reset();
    }

    return {
        rows,
        isValid,
        hasDuplicateMonths,
        isCreating: createOption.isPending,
        error: createOption.error,
        addRow,
        removeRow,
        updateRow,
        createAll,
        reset,
    };
}
```

with

```ts
    // Sequential so a failure stops at the row that failed and the order the
    // admin typed becomes the display order. A row that is already created only
    // sends a changed price: its months are fixed.
    async function saveAll(planTierId: string) {
        for (const [index, row] of rows.entries()) {
            const priceAmountMinor = parseDurationPrice(row.price) ?? 0;
            const saved = created[row.rowId];
            if (saved?.priceAmountMinor === priceAmountMinor) continue;
            const option = saved
                ? await updateOption.mutateAsync({ planTierId, optionId: saved.id, patch: { priceAmountMinor } })
                : await createOption.mutateAsync({
                      planTierId,
                      option: { kind: 'INITIAL', months: parseDurationMonths(row.months) ?? 0, priceAmountMinor, sortOrder: index },
                  });
            setCreated((current) => ({ ...current, [row.rowId]: option }));
        }
    }

    function reset() {
        setRows([makeRow()]);
        setCreated({});
        createOption.reset();
        updateOption.reset();
    }

    return {
        rows: rows.map((row) => ({ ...row, isCreated: row.rowId in created })),
        isValid,
        hasDuplicateMonths,
        isCreating: createOption.isPending || updateOption.isPending,
        error: createOption.error ?? updateOption.error,
        addRow,
        removeRow,
        updateRow,
        saveAll,
        reset,
    };
}
```

In `components/admin/PlanCreateDurations.tsx`, lines 38-42, replace

```tsx
                            required
                            value={row.months}
                            onChange={durations.updateRow}
                            className={adminInputClass('font-mono')}
                        />
```

with

```tsx
                            required
                            readOnly={row.isCreated}
                            value={row.months}
                            onChange={durations.updateRow}
                            className={adminInputClass('font-mono read-only:text-ink-faint')}
                        />
```

In the same file, line 55, replace

```tsx
                        {durations.rows.length > 1 && (
```

with

```tsx
                        {durations.rows.length > 1 && !row.isCreated && (
```

In `components/admin/PlanCreateForm.tsx`, line 440, replace

```tsx
        if (isEvent) await durations.createAll(planId);
```

with

```tsx
        if (isEvent) await durations.saveAll(planId);
```

- [ ] **Step 4: Run it, see it pass**

Run: `npx vitest run hooks/usePlanCreateDurations.test.tsx && npx tsc --noEmit`
Expected: 4 tests pass, no type errors.

- [ ] **Step 5: Commit**

```bash
git add hooks/usePlanCreateDurations.ts hooks/usePlanCreateDurations.test.tsx components/admin/PlanCreateDurations.tsx components/admin/PlanCreateForm.tsx
git commit -m "Send a changed price when a new plan is saved again" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E9: The new plan's requests, in order

The plan goes in hidden, then its lengths, then its modules, and the chosen visibility last. When a request fails the ones after it
aren't sent, so the plan stays hidden. Pressing Create again updates that plan with the fields as they are now.

"Default plan" goes with the last request too, so a half made plan is never the default. Modules go for event plans only, as the
form offers them only there.

**Files:**
- Create: `lib/adminPlanCreate.ts`, `hooks/usePlanCreateSave.ts`
- Test: `hooks/usePlanCreateSave.test.tsx`

Needs E5.

- [ ] **Step 1: Write the failing test**

Create `hooks/usePlanCreateSave.test.tsx`:

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { type PlanCreateDraft, usePlanCreateSave } from '@/hooks/usePlanCreateSave';
import type { PlanScope } from '@/lib/api/types';

vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/hooks/useAppConfig', async (importOriginal) => ({ ...(await importOriginal<object>()), invalidatePublicConfig: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    api: {
        post: (path: string, body: unknown) => send('POST', path, body),
        patch: (path: string, body: unknown) => send('PATCH', path, body),
        put: (path: string, body: unknown) => send('PUT', path, body),
    },
}));

const PLANS = '/api/admin/plan-tiers';
const PLAN = `${PLANS}/plan-1`;
const saved = eventPlanFixture({ id: 'plan-1', isPublic: false });

const requests: Array<[method: string, path: string, body?: unknown]> = [];
// The place in the list of the request the server refuses.
let refused: number | null = null;

async function send(method: string, path: string, body?: unknown) {
    requests.push([method, path, body]);
    if (requests.length - 1 === refused) throw new Error('refused');
    return saved;
}

const saveDurations = vi.fn();

function draft(overrides: Partial<PlanCreateDraft> = {}, fields: Record<string, string> = {}): PlanCreateDraft {
    const formData = new FormData();
    for (const [name, value] of Object.entries({ code: 'classic', name: 'Classic', priceCurrency: 'eur', ...fields })) formData.set(name, value);
    return {
        formData,
        visibility: 'LIVE',
        eventTypeKey: 'WEDDING',
        sortOrder: 3,
        isGiftable: true,
        limits: { storageBytes: null, maxMembers: 80 },
        moduleKeys: ['posts', 'gallery', 'schedule'],
        ...overrides,
    };
}

function wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

function renderSave(scope: PlanScope = 'EVENT') {
    const { result } = renderHook(() => usePlanCreateSave({ scope, saveDurations }), { wrapper });
    const save = async (toSave: PlanCreateDraft) => {
        let done: boolean | undefined;
        await act(async () => {
            done = await result.current.save(toSave);
        });
        return done;
    };
    return { result, save };
}

beforeEach(() => {
    requests.length = 0;
    refused = null;
    saveDurations.mockReset().mockImplementation((planId: string) => send('LENGTHS', planId));
});

describe('usePlanCreateSave', () => {
    it('saves the plan hidden, then its lengths and modules, and puts it on sale last', async () => {
        const { save } = renderSave();
        expect(await save(draft())).toBe(true);
        expect(requests).toEqual([
            [
                'POST',
                PLANS,
                expect.objectContaining({
                    code: 'CLASSIC',
                    name: 'Classic',
                    scope: 'EVENT',
                    eventTypeKey: 'WEDDING',
                    sortOrder: 3,
                    priceCurrency: 'EUR',
                    storageBytes: null,
                    maxMembers: 80,
                    isGiftable: true,
                    isPublic: false,
                    isAssignable: true,
                    isDefault: false,
                }),
            ],
            ['LENGTHS', 'plan-1', undefined],
            ['PUT', `${PLAN}/modules`, { moduleKeys: ['posts', 'gallery', 'schedule'] }],
            ['PATCH', PLAN, { isPublic: true, isAssignable: true }],
        ]);
    });

    it.each([
        ['the lengths fail', 1],
        ['the modules fail', 2],
        ['going on sale is refused', 3],
    ])('stops when %s, and sends the fields again the next time', async (_name, index) => {
        const { result, save } = renderSave();
        refused = index;
        expect(await save(draft())).toBe(false);
        expect(requests).toHaveLength(index + 1);
        expect(result.current.savedPlan?.id).toBe('plan-1');
        expect(result.current.error).toEqual(new Error('refused'));

        requests.length = 0;
        refused = null;
        expect(await save(draft({ limits: { storageBytes: 1024, maxMembers: 80 } }, { name: 'Classic plus' }))).toBe(true);
        expect(requests.map(([method, path]) => [method, path])).toEqual([
            ['PATCH', PLAN],
            ['LENGTHS', 'plan-1'],
            ['PUT', `${PLAN}/modules`],
            ['PATCH', PLAN],
        ]);
        expect(requests[0][2]).toMatchObject({ name: 'Classic plus', storageBytes: 1024, isPublic: false, isAssignable: true });
        expect(result.current.error).toBeNull();
    });

    it('makes the plan anew when the first request failed', async () => {
        const { result, save } = renderSave();
        refused = 0;
        expect(await save(draft())).toBe(false);
        expect(requests).toHaveLength(1);
        expect(result.current.savedPlan).toBeNull();

        refused = null;
        await save(draft());
        expect(requests[1].slice(0, 2)).toEqual(['POST', PLANS]);
    });

    it('sends the modules even when none is ticked', async () => {
        const { save } = renderSave();
        await save(draft({ moduleKeys: [] }));
        expect(requests[2]).toEqual(['PUT', `${PLAN}/modules`, { moduleKeys: [] }]);
    });

    it('sends nothing after the modules for a plan that stays hidden, unless it is the default', async () => {
        const { save } = renderSave();
        await save(draft({ visibility: 'HIDDEN' }));
        expect(requests).toHaveLength(3);

        await save(draft({ visibility: 'HIDDEN' }, { isDefault: 'on' }));
        expect(requests.at(-1)).toEqual(['PATCH', PLAN, { isPublic: false, isAssignable: true, isDefault: true }]);
    });

    it('sends an account plan its price, and no lengths or modules', async () => {
        const { save } = renderSave('ACCOUNT');
        await save(draft({ eventTypeKey: null, moduleKeys: [] }, { price: '19' }));
        expect(requests.map(([method]) => method)).toEqual(['POST', 'PATCH']);
        expect(requests[0][2]).toMatchObject({ scope: 'ACCOUNT', priceAmountMinor: 1_900 });
        expect(requests[0][2]).not.toHaveProperty('eventTypeKey');
        expect(requests[0][2]).not.toHaveProperty('maxMembers');
    });

    it('keeps a plan out of a form that was closed while it was saving', async () => {
        const { result } = renderSave();
        let release: () => void = () => {};
        saveDurations.mockImplementation(() => new Promise<void>((resolve) => (release = resolve)));

        let saving: Promise<boolean> | undefined;
        await act(async () => {
            saving = result.current.save(draft());
        });
        await vi.waitFor(() => expect(saveDurations).toHaveBeenCalled());
        act(() => result.current.reset());
        await act(async () => {
            release();
            expect(await saving).toBe(false);
        });
        expect(result.current.savedPlan).toBeNull();
        expect(result.current.isSaving).toBe(false);
    });
});
```

- [ ] **Step 2: Run it, see it fail**

Run: `npx vitest run hooks/usePlanCreateSave.test.tsx`
Expected: `Failed to resolve import "@/hooks/usePlanCreateSave"`.

- [ ] **Step 3: Write the code**

Create `lib/adminPlanCreate.ts`:

```ts
import { localInputToInstant, priceInputToMinor } from '@/lib/adminPlanForm';
import type { PlanLimitValues } from '@/lib/adminPlanLimits';
import { emptyToNull, numberOrNull } from '@/lib/adminUtils';
import { visibilityFlags } from '@/lib/adminVisibility';
import type { BillingPeriod, EventTypeConvention, PlanScope, PlanTierRequestDto } from '@/lib/api/types';

// The new plan form's controls that live in state rather than in FormData.
export type PlanCreateControls = {
    eventTypeKey: EventTypeConvention | null;
    sortOrder: number;
    isGiftable: boolean;
    limits: PlanLimitValues;
};

// The plan as it is first saved: hidden and not the default, so nothing is on sale before its lengths and modules are in.
export function planCreateRequest(
    formData: FormData,
    scope: PlanScope,
    { eventTypeKey, sortOrder, isGiftable, limits }: PlanCreateControls,
): PlanTierRequestDto {
    return {
        code: String(formData.get('code') ?? '')
            .trim()
            .toUpperCase(),
        scope,
        name: String(formData.get('name') ?? '').trim(),
        description: emptyToNull(formData.get('description')),
        sortOrder,
        isDefault: false,
        ...visibilityFlags('HIDDEN'),
        // An EVENT plan is priced by its durations, saved right after it.
        ...(scope === 'EVENT'
            ? { ...limits, isGiftable, eventTypeKey: eventTypeKey ?? undefined }
            : { priceAmountMinor: priceInputToMinor(formData.get('price')) }),
        priceCurrency: emptyToNull(formData.get('priceCurrency'))?.toUpperCase() ?? null,
        billingPeriod: (emptyToNull(formData.get('billingPeriod')) as BillingPeriod | null) ?? null,
        discountPercent: numberOrNull(formData.get('discountPercent')),
        discountLabel: emptyToNull(formData.get('discountLabel')),
        discountStartsAt: localInputToInstant(formData.get('discountStartsAt')),
        discountEndsAt: localInputToInstant(formData.get('discountEndsAt')),
    };
}
```

Create `hooks/usePlanCreateSave.ts`:

```ts
'use client';

import { useMutation } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { useRefreshPlans } from '@/hooks/useAdminCoverageOptions';
import { type PlanCreateControls, planCreateRequest } from '@/lib/adminPlanCreate';
import { planPatchFromFormData } from '@/lib/adminPlanEditor';
import { checked } from '@/lib/adminUtils';
import { type Visibility, visibilityFlags } from '@/lib/adminVisibility';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import type { ModuleKey, PlanScope, PlanTierPatchDto, PlanTierResponseDto } from '@/lib/api/types';

export type PlanCreateDraft = PlanCreateControls & { formData: FormData; visibility: Visibility; moduleKeys: ModuleKey[] };

// The new plan form's requests. The plan is saved hidden, then its lengths, then its modules, and only then takes the
// chosen visibility. So one that fails halfway is never on sale.
export function usePlanCreateSave({ scope, saveDurations }: { scope: PlanScope; saveDurations: (planId: string) => Promise<void> }) {
    const refreshPlans = useRefreshPlans();
    // The plan, once the first request is through. From then on Create updates it.
    const [savedPlan, setSavedPlan] = useState<PlanTierResponseDto | null>(null);
    // Back closes the form even while it saves. The plan on its way then belongs to no form.
    const run = useRef(0);

    const mutation = useMutation({
        mutationFn: async ({ formData, visibility, moduleKeys, ...controls }: PlanCreateDraft) => {
            const startedIn = run.current;
            const { planTiers } = endpoints.admin;
            const plan = savedPlan
                ? await api.patch<PlanTierResponseDto>(
                      planTiers.byId(savedPlan.id),
                      planPatchFromFormData(savedPlan, formData, { ...controls, visibility: 'HIDDEN' }),
                  )
                : await api.post<PlanTierResponseDto>(planTiers.list, planCreateRequest(formData, scope, controls));
            if (run.current === startedIn) setSavedPlan(plan);

            if (scope === 'EVENT') {
                await saveDurations(plan.id);
                // Always, even with none ticked: a plan whose modules are never sent keeps every module.
                await api.put(planTiers.modules(plan.id), { moduleKeys });
            }

            const isDefault = checked(formData, 'isDefault');
            if (visibility === 'HIDDEN' && !isDefault) return;
            const patch: PlanTierPatchDto = { ...visibilityFlags(visibility), ...(isDefault && { isDefault }) };
            await api.patch(planTiers.byId(plan.id), patch);
        },
        onSettled: refreshPlans,
    });

    // True when everything went through and the form is still open.
    async function save(draft: PlanCreateDraft): Promise<boolean> {
        const startedIn = run.current;
        try {
            await mutation.mutateAsync(draft);
        } catch {
            // The form shows `error`.
            return false;
        }
        return run.current === startedIn;
    }

    function reset() {
        run.current += 1;
        setSavedPlan(null);
        mutation.reset();
    }

    return { savedPlan, isSaving: mutation.isPending, error: mutation.error, save, reset };
}
```

- [ ] **Step 4: Run it, see it pass**

Run: `npx vitest run hooks/usePlanCreateSave.test.tsx && npx tsc --noEmit`
Expected: 9 tests pass, no type errors.

- [ ] **Step 5: Commit**

```bash
git add lib/adminPlanCreate.ts hooks/usePlanCreateSave.ts hooks/usePlanCreateSave.test.tsx
git commit -m "Save a new plan hidden and put it on sale last" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E10: The new plan form

The form moves to its own file, its state to a hook. What changes for the admin:

- limits must be picked, storage starts at GB, Members show only with Posts
- notices show at the end of the form once the plan has a name
- when a request fails after the plan was saved, text 7 and the reason show, and the code, the event type and the lengths that were
  made can't change any more
- the Limits heading goes from account plans, where it had nothing under it

**Files:**
- Create: `hooks/usePlanCreateForm.ts`, `components/admin/PlanCreateNewForm.tsx`
- Modify: `components/admin/PlanCreateForm.tsx:3-39, 321-651`
- Modify: `hooks/usePlanCreateDurations.ts:77-80`
- Test: `components/admin/PlanCreateNewForm.test.tsx`

Needs D2, E2, E3, E4, E8, E9.

- [ ] **Step 1: Write the failing test**

Create `components/admin/PlanCreateNewForm.test.tsx`:

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { PlanCreateNewForm } from '@/components/admin/PlanCreateNewForm';
import { ApiError } from '@/lib/api/client';
import type { PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import messages from '@/messages/en.json';

const api = vi.hoisted(() => ({ post: vi.fn(), patch: vi.fn(), put: vi.fn() }));

vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/hooks/useAppConfig', async (importOriginal) => ({ ...(await importOriginal<object>()), invalidatePublicConfig: vi.fn() }));
vi.mock('@/hooks/useEventTypeModuleMatrix', () => ({ useEventTypeModuleMatrix: () => ({ data: undefined }) }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<object>()), api }));

const text = messages.AdminPage;

const eventTypes: PlatformEventTypeResponseDto[] = [
    {
        id: 'wedding',
        eventTypeKey: 'WEDDING',
        name: { en: 'Wedding', el: 'Γάμος' },
        tagline: {},
        icon: 'heart',
        accentToken: 'rose',
        voice: {} as never,
        isEnabled: true,
        sortOrder: 0,
        imageUrl: null,
    },
];

const modules: PlatformModuleResponseDto[] = ['posts', 'gallery', 'schedule', 'wishbook'].map((moduleKey, sortOrder) => ({
    id: moduleKey,
    moduleKey,
    name: moduleKey,
    description: null,
    isEnabled: true,
    sortOrder,
}));

const onCreatedAction = vi.fn();

function renderForm() {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={messages}>
                <PlanCreateNewForm
                    open
                    onCloseAction={vi.fn()}
                    onCreatedAction={onCreatedAction}
                    plans={[]}
                    eventTypes={eventTypes}
                    modules={modules}
                    scope="EVENT"
                    initialEventTypeKey="WEDDING"
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const field = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const months = () => screen.getByRole('spinbutton', { name: text.plans.durations.months });
const type = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } });
const pick = (group: string, mode: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('radio', { name: mode }));
const create = () => fireEvent.click(screen.getByRole('button', { name: text.plans.create.submit }));

function fillIn() {
    type(field('name'), 'Classic');
    type(months(), '6');
    type(screen.getByRole('spinbutton', { name: text.plans.durations.price }), '49');
}

beforeEach(() => {
    api.post
        .mockReset()
        .mockImplementation(async (path: string, body: object) =>
            path.endsWith('/coverage-options')
                ? { id: 'length-1', ...body }
                : eventPlanFixture({ id: 'plan-1', name: 'Classic', code: 'CLASSIC', isPublic: false }),
        );
    api.patch.mockReset().mockResolvedValue(eventPlanFixture({ id: 'plan-1', name: 'Classic', code: 'CLASSIC' }));
    api.put.mockReset().mockResolvedValue({});
    onCreatedAction.mockReset();
});
afterEach(cleanup);

describe('PlanCreateNewForm', () => {
    it('sends nothing until every limit is picked, and counts storage in GB', async () => {
        renderForm();
        fillIn();
        fireEvent.click(screen.getByRole('checkbox', { name: 'posts' }));

        create();
        expect(api.post).not.toHaveBeenCalled();
        pick('Storage', 'Up to');
        type(screen.getByRole('spinbutton', { name: 'Storage' }), '5');
        create();
        expect(api.post).not.toHaveBeenCalled();

        pick('Members', 'Unlimited');
        create();
        await waitFor(() => expect(onCreatedAction).toHaveBeenCalledWith('Classic'));
        expect(api.post.mock.calls[0][1]).toMatchObject({ code: 'CLASSIC', storageBytes: 5 * 1024 ** 3, maxMembers: null, isPublic: false });
        expect(api.put).toHaveBeenCalledWith('/api/admin/plan-tiers/plan-1/modules', { moduleKeys: ['posts', 'gallery', 'schedule'] });
    });

    it('asks for Members only with Posts', () => {
        renderForm();
        expect(screen.queryByRole('group', { name: 'Members' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('checkbox', { name: 'posts' }));
        expect(screen.getByRole('group', { name: 'Members' })).toBeInTheDocument();
    });

    it('says the plan was saved as hidden and why, and finishes the same plan the next time', async () => {
        renderForm();
        fillIn();
        pick('Storage', 'Unlimited');
        const problem = { code: 'NOTHING_TO_OPEN', moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null };
        api.patch.mockRejectedValueOnce(new ApiError(409, { errorCode: 5231, details: { problems: [problem] } }));

        create();
        expect(await screen.findByText("Classic was saved as hidden. It isn't on sale.")).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent("Guests can't open anything on this plan.");
        expect(onCreatedAction).not.toHaveBeenCalled();
        expect(field('code')).toHaveAttribute('readonly');
        expect(months()).toHaveAttribute('readonly');

        fireEvent.click(screen.getByRole('checkbox', { name: 'wishbook' }));
        create();
        await waitFor(() => expect(onCreatedAction).toHaveBeenCalledWith('Classic'));
        // One plan and one length, from the first time.
        expect(api.post).toHaveBeenCalledTimes(2);
        expect(api.put).toHaveBeenLastCalledWith('/api/admin/plan-tiers/plan-1/modules', { moduleKeys: ['wishbook'] });
        expect(api.patch.mock.calls.at(-1)).toEqual(['/api/admin/plan-tiers/plan-1', { isPublic: true, isAssignable: true }]);
    });

    it('gives its notices once the plan has a name', () => {
        renderForm();
        expect(screen.queryByText('No extension on sale.')).not.toBeInTheDocument();
        type(field('name'), 'Classic');
        expect(screen.getByText('No extension on sale.')).toBeInTheDocument();
    });
});
```

- [ ] **Step 2: Run it, see it fail**

Run: `npx vitest run components/admin/PlanCreateNewForm.test.tsx`
Expected: `Failed to resolve import "@/components/admin/PlanCreateNewForm"`.

- [ ] **Step 3: Write the code**

Create `hooks/usePlanCreateForm.ts`:

```ts
'use client';

import type * as React from 'react';
import { useRef, useState } from 'react';

import { usePlanCreateAssignments } from '@/hooks/usePlanCreateAssignments';
import { usePlanCreateDurations } from '@/hooks/usePlanCreateDurations';
import { usePlanCreateSave } from '@/hooks/usePlanCreateSave';
import { usePlanNameWarning } from '@/hooks/usePlanNameWarning';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import { parseDurationPrice } from '@/lib/adminPlanDurations';
import { codeFromName, defaultCurrency } from '@/lib/adminPlanForm';
import { NEW_PLAN_LIMITS, planLimitValues } from '@/lib/adminPlanLimits';
import { type Visibility, visibilityFlags } from '@/lib/adminVisibility';
import type { EventTypeConvention, PlanScope, PlanTierResponseDto, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';
import type { NoticePlan } from '@/lib/planNotices';
import { nextSortOrder } from '@/lib/sortOrder';

export type UsePlanCreateFormArgs = {
    plans: PlanTierResponseDto[];
    eventTypes: PlatformEventTypeResponseDto[];
    modules: PlatformModuleResponseDto[];
    scope: PlanScope;
    initialEventTypeKey: EventTypeConvention | null;
    onCloseAction: () => void;
    onCreatedAction: (name: string) => void;
};

export function usePlanCreateForm({ plans, eventTypes, modules, scope, initialEventTypeKey, onCloseAction, onCreatedAction }: UsePlanCreateFormArgs) {
    const isEvent = scope === 'EVENT';
    // Every duration of an EVENT plan is sold in one currency, so it starts filled in.
    const startCurrency = isEvent ? defaultCurrency() : '';
    const formRef = useRef<HTMLFormElement>(null);
    const [name, setName] = useState('');
    const [codeOverride, setCodeOverride] = useState<string | null>(null);
    const [currency, setCurrency] = useState(startCurrency);
    const [limits, setLimits] = useState(NEW_PLAN_LIMITS);
    const [visibility, setVisibility] = useState<Visibility>('LIVE');
    const [isGiftable, setIsGiftable] = useState(true);
    const nameWarning = usePlanNameWarning(name);
    const assignments = usePlanCreateAssignments(eventTypes, modules, initialEventTypeKey);
    const durations = usePlanCreateDurations();
    const { savedPlan, isSaving, error, save, reset } = usePlanCreateSave({ scope, saveDurations: durations.saveAll });
    const { noticeLines } = usePlanNoticeLines(plans, assignments.orderedModules);

    // An event takes guests only with Posts.
    const takesGuests = assignments.moduleKeys.includes('posts');
    // An EVENT plan needs its event type and at least one duration to be on sale.
    const canSubmit = !isSaving && (!isEvent || (Boolean(assignments.eventTypeKey) && durations.isValid));

    // The code is an identifier the admin should not have to invent: it follows the
    // name until they deliberately type over it, and is fixed once the plan is saved.
    const code =
        savedPlan?.code ??
        codeOverride ??
        codeFromName(
            name,
            plans.map((plan) => plan.code),
        );

    // The plan as it would go on sale. Extensions are added to it afterwards.
    const draft: NoticePlan = {
        id: savedPlan?.id ?? 'new',
        name: name.trim(),
        eventTypeKey: assignments.eventTypeKey,
        ...visibilityFlags(visibility),
        priceCurrency: currency.trim(),
        moduleKeys: assignments.moduleKeys,
        initialOptions: durations.rows.flatMap((row) => {
            const priceAmountMinor = parseDurationPrice(row.price);
            return priceAmountMinor === null ? [] : [{ active: true, priceAmountMinor }];
        }),
        extensionOptions: [],
    };

    function handleNameChange(event: React.ChangeEvent<HTMLInputElement>) {
        setName(event.currentTarget.value);
    }

    // Clearing the field hands the code back to the name rather than pinning it empty.
    function handleCodeChange(event: React.ChangeEvent<HTMLInputElement>) {
        setCodeOverride(event.currentTarget.value.toUpperCase() || null);
    }

    function handleCurrencyChange(event: React.ChangeEvent<HTMLInputElement>) {
        setCurrency(event.currentTarget.value);
    }

    function resetForm() {
        formRef.current?.reset();
        setName('');
        setCodeOverride(null);
        setCurrency(startCurrency);
        setLimits(NEW_PLAN_LIMITS);
        setVisibility('LIVE');
        setIsGiftable(true);
        assignments.resetAssignments();
        durations.reset();
        reset();
    }

    function handleClose() {
        resetForm();
        onCloseAction();
    }

    async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!canSubmit) return;
        const saved = await save({
            formData: new FormData(event.currentTarget),
            visibility,
            eventTypeKey: assignments.eventTypeKey,
            sortOrder: nextSortOrder(plans),
            isGiftable,
            limits: planLimitValues(limits, takesGuests),
            moduleKeys: assignments.moduleKeys,
        });
        if (!saved) return;
        resetForm();
        onCreatedAction(draft.name);
    }

    return {
        formRef,
        isEvent,
        name,
        nameWarning,
        code,
        currency,
        limits,
        setLimits,
        takesGuests,
        visibility,
        setVisibility,
        isGiftable,
        setIsGiftable,
        assignments,
        durations,
        // Its notices name the plan, so they wait for a name.
        noticeLines: draft.name ? noticeLines(draft) : [],
        savedPlan,
        isSaving,
        error,
        canSubmit,
        handleNameChange,
        handleCodeChange,
        handleCurrencyChange,
        handleClose,
        handleSubmit,
    };
}
```

Create `components/admin/PlanCreateNewForm.tsx`:

```tsx
'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { AdminField, adminInputClass } from '@/components/admin/AdminField';
import { AdminSection } from '@/components/admin/AdminSection';
import { AdminSwitch } from '@/components/admin/AdminSwitch';
import { PlanCreateAssignments } from '@/components/admin/PlanCreateAssignments';
import { PlanCreateDurations } from '@/components/admin/PlanCreateDurations';
import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { VisibilitySegmentedControl } from '@/components/admin/VisibilitySegmentedControl';
import { usePlanCreateForm, type UsePlanCreateFormArgs } from '@/hooks/usePlanCreateForm';
import type { BillingPeriod } from '@/lib/api/types';

const BILLING_PERIODS: BillingPeriod[] = ['ONE_TIME'];

export function PlanCreateNewForm({ open, ...args }: { open: boolean } & UsePlanCreateFormArgs) {
    const t = useTranslations('AdminPage');
    const { formRef, ...form } = usePlanCreateForm(args);
    const { assignments, isEvent, savedPlan } = form;

    return (
        <AdminDrawer
            open={open}
            onClose={form.handleClose}
            closeDisabled={form.isSaving}
            closeLabel={t('cancel')}
            title={t('plans.create.title')}
            subtitle={t('plans.create.subtitle')}
            footer={
                <>
                    <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-muted">{args.scope}</span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={form.handleClose}
                            disabled={form.isSaving}
                            className="min-h-9 rounded-md border border-border px-3.5 text-sm font-semibold text-ink-muted disabled:opacity-50"
                        >
                            {t('cancel')}
                        </button>
                        <button
                            type="submit"
                            form="plan-create-form"
                            disabled={!form.canSubmit}
                            className="inline-flex min-h-9 items-center gap-2 rounded-md bg-ink px-3.5 text-sm font-semibold text-white disabled:opacity-50"
                        >
                            {form.isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                            {t('plans.create.submit')}
                        </button>
                    </div>
                </>
            }
        >
            <form id="plan-create-form" ref={formRef} onSubmit={form.handleSubmit} className="space-y-5">
                {/* Identity */}
                <AdminSection title={t('plans.sections.identity')}>
                    <div className="grid grid-cols-2 gap-2.5">
                        <AdminField label={t('fields.name')} required hint={form.nameWarning} hintTone="warn" className="col-span-2">
                            <input
                                required
                                name="name"
                                maxLength={100}
                                value={form.name}
                                onChange={form.handleNameChange}
                                className={adminInputClass()}
                            />
                        </AdminField>
                        <AdminField label={t('fields.code')} required hint={t('fields.codeHint')} className="col-span-2">
                            <input
                                required
                                name="code"
                                placeholder="ENTERPRISE"
                                pattern="[A-Z0-9_]+"
                                maxLength={30}
                                readOnly={savedPlan !== null}
                                value={form.code}
                                onChange={form.handleCodeChange}
                                spellCheck={false}
                                className={adminInputClass('font-mono read-only:text-ink-faint')}
                            />
                        </AdminField>
                        <AdminField label={t('fields.description')} optional className="col-span-2">
                            <input name="description" className={adminInputClass()} />
                        </AdminField>
                    </div>
                </AdminSection>

                {/* Limits */}
                {isEvent && (
                    <AdminSection title={t('plans.sections.limits')}>
                        <PlanLimitFields limits={form.limits} takesGuests={form.takesGuests} onChangeAction={form.setLimits} />
                    </AdminSection>
                )}

                {/* Durations */}
                {isEvent && <PlanCreateDurations durations={form.durations} />}

                {/* Pricing */}
                <AdminSection title={t('plans.sections.pricing')}>
                    <div className="grid grid-cols-2 gap-2.5">
                        {!isEvent && (
                            <AdminField label={t('fields.price')} optional className="col-span-1">
                                <input name="price" type="number" min={0} step="0.01" placeholder="499" className={adminInputClass('max-w-32')} />
                            </AdminField>
                        )}
                        {/* Every duration of an EVENT plan is sold in this currency. */}
                        <AdminField
                            label={t('fields.priceCurrency')}
                            required={isEvent}
                            optional={!isEvent}
                            hint={isEvent ? t('fields.priceCurrencyEventHint') : undefined}
                            className="col-span-1"
                        >
                            <input
                                name="priceCurrency"
                                required={isEvent}
                                maxLength={3}
                                value={form.currency}
                                onChange={form.handleCurrencyChange}
                                placeholder="EUR"
                                className={adminInputClass('max-w-20')}
                            />
                        </AdminField>
                        <AdminField label={t('fields.billingPeriod')} optional className="col-span-2">
                            <select name="billingPeriod" defaultValue="" className={adminInputClass('max-w-40')}>
                                <option value="">{t('none')}</option>
                                {BILLING_PERIODS.map((item) => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>
                        </AdminField>
                    </div>
                </AdminSection>

                {/* Promotion */}
                <AdminSection title={t('plans.sections.promotion')} description={t('plans.sections.promotionHint')}>
                    <div className="grid grid-cols-2 gap-2.5">
                        <AdminField label={t('fields.discountPercent')} optional className="col-span-1">
                            <input name="discountPercent" type="number" min={0} max={100} step="0.01" className={adminInputClass('max-w-24')} />
                        </AdminField>
                        <AdminField label={t('fields.discountLabel')} optional className="col-span-1">
                            <input name="discountLabel" maxLength={100} className={adminInputClass()} />
                        </AdminField>
                        <AdminField label={t('fields.discountStartsAt')} optional hint={t('fields.discountBoundHint')} className="col-span-1">
                            <input name="discountStartsAt" type="datetime-local" className={adminInputClass()} />
                        </AdminField>
                        <AdminField label={t('fields.discountEndsAt')} optional hint={t('fields.discountEndsAtHint')} className="col-span-1">
                            <input name="discountEndsAt" type="datetime-local" className={adminInputClass()} />
                        </AdminField>
                    </div>
                </AdminSection>

                {/* Availability */}
                <AdminSection title={t('plans.sections.availability')}>
                    <label className="flex min-h-10 cursor-pointer items-center gap-2 border-b border-border/70 py-2 text-sm font-semibold text-ink-muted">
                        <input type="checkbox" name="isDefault" className="h-4 w-4 accent-primary" />
                        <span>{t('fields.isDefault')}</span>
                    </label>
                    <VisibilitySegmentedControl
                        title={t('fields.visibility')}
                        value={form.visibility}
                        onChangeAction={form.setVisibility}
                        labels={{ LIVE: t('fields.visibilityLive'), HIDDEN: t('fields.visibilityHidden'), ARCHIVED: t('fields.visibilityArchived') }}
                        hints={{
                            LIVE: t('fields.visibilityLiveHint'),
                            HIDDEN: t('fields.visibilityHiddenHint'),
                            ARCHIVED: t('fields.visibilityArchivedHint'),
                        }}
                    />
                    {/* Gifting (EVENT plans only) */}
                    {isEvent && (
                        <div className="mt-4 overflow-hidden rounded-md border border-border/70">
                            <AdminSwitch
                                label={t('fields.isGiftable')}
                                description={t('fields.isGiftableHint')}
                                checked={form.isGiftable}
                                onCheckedChangeAction={form.setIsGiftable}
                            />
                        </div>
                    )}
                </AdminSection>

                {/* Event type and modules */}
                {isEvent && (
                    <PlanCreateAssignments
                        eventTypeKey={assignments.eventTypeKey}
                        moduleKeys={assignments.moduleKeys}
                        lockedModuleKeys={assignments.lockedModuleKeys}
                        eventTypes={assignments.orderedEventTypes}
                        modules={assignments.orderedModules}
                        eventTypeLocked={Boolean(args.initialEventTypeKey) || savedPlan !== null}
                        onEventTypeSelectAction={assignments.handleEventTypeSelect}
                        onModuleChangeAction={assignments.handleModuleChange}
                    />
                )}

                {/* Notices */}
                <PlanNotices lines={form.noticeLines} />

                {/* What a failed save left behind, and why it failed */}
                {savedPlan && form.error && (
                    <p className="text-sm font-semibold text-ink">{t('plans.create.savedHidden', { plan: savedPlan.name })}</p>
                )}
                <PlanRequestError error={form.error} />
            </form>
        </AdminDrawer>
    );
}
```

Delete the old one: everything in `components/admin/PlanCreateForm.tsx` from `function PlanCreateNewForm({` (line 321) to the end.

```bash
sed -i '/^function PlanCreateNewForm(/,$d' components/admin/PlanCreateForm.tsx
```

In `components/admin/PlanCreateForm.tsx`, lines 3-39, replace

```tsx
import { useCreate, useCustomMutation, useInvalidate } from '@refinedev/core';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { type ChangeEvent, useCallback, useMemo, useRef, useState } from 'react';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { AdminField, adminInputClass } from '@/components/admin/AdminField';
import { AdminSection } from '@/components/admin/AdminSection';
import { AdminSwitch } from '@/components/admin/AdminSwitch';
import { PlanCreateAssignments } from '@/components/admin/PlanCreateAssignments';
import { PlanCreateDurations } from '@/components/admin/PlanCreateDurations';
import { VisibilitySegmentedControl } from '@/components/admin/VisibilitySegmentedControl';
import { useDuplicatePlanTier } from '@/hooks/useAdmin';
import { invalidatePublicConfig } from '@/hooks/useAppConfig';
import { useLocalizedText } from '@/hooks/useLocalizedText';
import { usePlanCreateAssignments } from '@/hooks/usePlanCreateAssignments';
import { usePlanCreateDurations } from '@/hooks/usePlanCreateDurations';
import { usePlanNameWarning } from '@/hooks/usePlanNameWarning';
import { codeFromName, defaultCurrency, localInputToInstant, priceInputToMinor, STORAGE_UNITS, storageInputToBytes } from '@/lib/adminPlanForm';
import { adminErrorMessageKey, checked, emptyToNull, numberOrNull } from '@/lib/adminUtils';
import { type Visibility, visibilityFlags } from '@/lib/adminVisibility';
import { endpoints } from '@/lib/api/endpoints';
import type {
    BillingPeriod,
    EventTypeConvention,
    PlanScope,
    PlanTierRequestDto,
    PlanTierResponseDto,
    PlatformEventTypeResponseDto,
    PlatformModuleResponseDto,
} from '@/lib/api/types';
import { nextSortOrder } from '@/lib/sortOrder';

const BILLING_PERIODS: BillingPeriod[] = ['ONE_TIME'];

type CloneRow = {
```

with

```tsx
import { useInvalidate } from '@refinedev/core';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { type ChangeEvent, useCallback, useMemo, useState } from 'react';

import { AdminDrawer } from '@/components/admin/AdminDrawer';
import { AdminField, adminInputClass } from '@/components/admin/AdminField';
import { AdminSection } from '@/components/admin/AdminSection';
import { PlanCreateNewForm } from '@/components/admin/PlanCreateNewForm';
import { useDuplicatePlanTier } from '@/hooks/useAdmin';
import { invalidatePublicConfig } from '@/hooks/useAppConfig';
import { useLocalizedText } from '@/hooks/useLocalizedText';
import { usePlanNameWarning } from '@/hooks/usePlanNameWarning';
import { codeFromName } from '@/lib/adminPlanForm';
import { adminErrorMessageKey, emptyToNull } from '@/lib/adminUtils';
import type { EventTypeConvention, PlanScope, PlanTierResponseDto, PlatformEventTypeResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

type CloneRow = {
```

In `hooks/usePlanCreateDurations.ts`, lines 77-80 (as E8 left them), replace

```ts
        hasDuplicateMonths,
        isCreating: createOption.isPending || updateOption.isPending,
        error: createOption.error ?? updateOption.error,
        addRow,
```

with

```ts
        hasDuplicateMonths,
        addRow,
```

Then tidy the end of the shortened file: `npx prettier --write components/admin/PlanCreateForm.tsx`.

- [ ] **Step 4: Run it, see it pass**

Run: `npx vitest run components/admin/PlanCreateNewForm.test.tsx hooks/usePlanCreateDurations.test.tsx hooks/usePlanCreateSave.test.tsx && npx tsc --noEmit && npx eslint components/admin hooks`
Expected: every test passes, no type or lint errors.

- [ ] **Step 5: Commit**

```bash
git add hooks/usePlanCreateForm.ts hooks/usePlanCreateDurations.ts components/admin/PlanCreateNewForm.tsx components/admin/PlanCreateNewForm.test.tsx components/admin/PlanCreateForm.tsx
git commit -m "Ask for a new plan's limits and never leave it half made on sale" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

- [ ] **Step 6: The two old texts**

The owner approved these exact words on 2026-12-29. Nothing reads `fields.blankUnlimited` any more, and "Blank means no limit." is no longer true.

In `messages/en.json`, lines 4553-4554, replace

```json
            "blankUnlimited": "Blank = unlimited",
            "codeHint": "Filled in from the name. Change it only if the backend expects a specific code.",
```

with

```json
            "codeHint": "Filled in from the name. Change it only if the backend expects a specific code.",
```

In the same file, line 4668, replace

```json
                "limitsHint": "Blank means no limit. These caps apply to every event on this plan.",
```

with

```json
                "limitsHint": "These caps apply to every event on this plan.",
```

In `messages/el.json`, lines 4684-4685, replace

```json
            "blankUnlimited": "Κενό = απεριόριστο",
            "codeHint": "Συμπληρώνεται από το όνομα. Αλλάξτε το μόνο αν το backend περιμένει συγκεκριμένο κωδικό.",
```

with

```json
            "codeHint": "Συμπληρώνεται από το όνομα. Αλλάξτε το μόνο αν το backend περιμένει συγκεκριμένο κωδικό.",
```

In the same file, line 4800, replace

```json
                "limitsHint": "Κενό σημαίνει χωρίς όριο. Τα όρια ισχύουν για κάθε εκδήλωση σε αυτό το πλάνο.",
```

with

```json
                "limitsHint": "Τα όρια ισχύουν για κάθε εκδήλωση σε αυτό το πλάνο.",
```

Run: `git grep -n "blankUnlimited"`, then `npx vitest run components/admin hooks/usePlanEditorState.test.tsx && npx tsc --noEmit`
Expected: the first prints nothing, every test passes, no type errors.

```bash
git add messages/en.json messages/el.json
git commit -m "Drop the admin's old words about blank limits" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E11: Guest upload without Posts

Without Posts the QR code is the only way in for photos, so the server treats "Guest QR upload" as on whatever is saved. In the
plan modules grid the switch shows on and locked, and the cell says On. On the admin's page of one event the setting says On and has no
Edit, judged by the modules that event has: a bought or granted Posts gives the setting back. What is saved isn't touched, so a plan
or event that gets Posts later obeys it again.

**Files:**
- Modify: `lib/planModuleConfig.ts:136`
- Modify: `lib/planModuleGrid.ts:9, 13, 78-80`
- Modify: `hooks/usePlanModuleCellDraft.ts:17-18, 143-144`
- Modify: `components/admin/plans/PlanModuleConfigField.tsx:17-19, 26-27, 65-66`
- Modify: `components/admin/plans/PlanModuleConfigFields.tsx:10-12, 19-20, 35-36`
- Modify: `components/admin/plans/PlanModuleConfigPopover.tsx:60-61`
- Modify: `components/admin/plans/PlanModuleGridCell.tsx:29`
- Modify: `lib/adminEvents.ts:14, 211-214, 227-232`
- Modify: `components/admin/events/EventModuleConfigItem.tsx:11-17, 33-37, 47`, `components/admin/events/EventModuleRow.tsx:103`
- Test: `lib/planModuleConfig.test.ts`, `lib/planModuleGrid.test.ts`, `lib/adminEvents.test.ts`,
  `hooks/usePlanModuleCellDraft.test.tsx`, `components/admin/plans/PlanModuleGridCell.test.tsx`,
  `components/admin/plans/PlanModuleConfigFields.test.tsx`, `components/admin/events/EventModuleConfigItem.test.tsx`

Needs D3 (same files).

- [ ] **Step 1: Write the failing tests**

In `lib/planModuleConfig.test.ts`, lines 16-18, replace

```ts
    limitedKeysFromDraft,
    mergeConfigDraft,
    readableConfigChanges,
```

with

```ts
    limitedKeysFromDraft,
    lockedOnKeys,
    mergeConfigDraft,
    readableConfigChanges,
```

In the same file, lines 36-39, replace

```ts
    it('returns nothing for an unknown module', () => {
        expect(knownConfigFields('posts')).toEqual([]);
    });
});
```

with

```ts
    it('returns nothing for an unknown module', () => {
        expect(knownConfigFields('posts')).toEqual([]);
    });
});

describe('lockedOnKeys', () => {
    it('locks guest upload on for a gallery without Posts', () => {
        expect(lockedOnKeys('gallery', ['gallery', 'wishbook'])).toEqual(['qrUploadEnabled']);
        expect(lockedOnKeys('gallery', ['posts', 'gallery'])).toEqual([]);
        expect(lockedOnKeys('wishbook', ['wishbook'])).toEqual([]);
    });
});
```

`lib/planModuleGrid.test.ts`: the plan `basic` has a gallery and no Posts, so its cell now also says which setting counts as on.

In `lib/planModuleGrid.test.ts`, lines 128-134, replace

```ts
        expect(gallery.cells[0]).toEqual({
            planId: 'p1',
            moduleKey: 'gallery',
            kind: 'included',
            config: { qrUploadEnabled: false },
            seedConfig: { qrUploadEnabled: true },
        });
```

with

```ts
        expect(gallery.cells[0]).toEqual({
            planId: 'p1',
            moduleKey: 'gallery',
            kind: 'included',
            config: { qrUploadEnabled: false },
            seedConfig: { qrUploadEnabled: true },
            lockedOnKeys: ['qrUploadEnabled'],
        });
```

`components/admin/plans/PlanModuleGridCell.test.tsx`: its cell gets the new field, and a gallery test joins it.

In `components/admin/plans/PlanModuleGridCell.test.tsx`, lines 10-17, replace

```tsx
function renderCell(config: Record<string, unknown>) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <table>
                <tbody>
                    <tr>
                        <PlanModuleGridCell
                            cell={{ planId: 'p1', moduleKey: 'vendors', kind: 'included', config, seedConfig: {} }}
```

with

```tsx
function renderCell(config: Record<string, unknown>, moduleKey = 'vendors', lockedOnKeys: string[] = []) {
    return render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <table>
                <tbody>
                    <tr>
                        <PlanModuleGridCell
                            cell={{ planId: 'p1', moduleKey, kind: 'included', config, seedConfig: {}, lockedOnKeys }}
```

In the same file, lines 45-48, replace

```tsx
        renderCell({ ...VENDORS, allowedTypes: [] });
        expect(screen.getByText('None')).toBeInTheDocument();
    });
});
```

with

```tsx
        renderCell({ ...VENDORS, allowedTypes: [] });
        expect(screen.getByText('None')).toBeInTheDocument();
    });

    it('says On for a setting that counts as on whatever is saved', () => {
        const { container } = renderCell({ qrUploadEnabled: false }, 'gallery', ['qrUploadEnabled']);
        expect(container).toHaveTextContent('Guest QR upload On');
        cleanup();
        expect(renderCell({ qrUploadEnabled: false }, 'gallery').container).toHaveTextContent('Guest QR upload Off');
    });
});
```

`hooks/usePlanModuleCellDraft.test.tsx`: its cell gets the new field too, or the cast no longer compiles.

In `hooks/usePlanModuleCellDraft.test.tsx`, line 19, replace

```tsx
const cell = { planId: 'p1', moduleKey: 'vendors', kind: 'included', config: VENDORS_CONFIG, seedConfig: VENDORS_CONFIG } as EditableCell;
```

with

```tsx
const cell: EditableCell = {
    planId: 'p1',
    moduleKey: 'vendors',
    kind: 'included',
    config: VENDORS_CONFIG,
    seedConfig: VENDORS_CONFIG,
    lockedOnKeys: [],
};
```

Create `components/admin/plans/PlanModuleConfigFields.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanModuleConfigFields } from '@/components/admin/plans/PlanModuleConfigFields';
import { knownConfigFields } from '@/lib/planModuleConfig';
import messages from '@/messages/en.json';

const text = messages.AdminPage.plans.grid.cell.fields;

function renderGallery(lockedOnKeys: string[]) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <PlanModuleConfigFields
                fields={knownConfigFields('gallery')}
                draft={{ qrUploadEnabled: 'false', memberArchiveAfterEnd: 'false' }}
                limitedKeys={[]}
                lockedOnKeys={lockedOnKeys}
                errors={{}}
                onLimitModeChangeAction={vi.fn()}
                onLimitValueChangeAction={vi.fn()}
                onSwitchChangeAction={vi.fn()}
                onTypeChangeAction={vi.fn()}
            />
        </NextIntlClientProvider>,
    );
    return {
        upload: screen.getByRole('switch', { name: text.qrUploadEnabled }),
        download: screen.getByRole('switch', { name: new RegExp(text.memberArchiveAfterEnd) }),
    };
}

afterEach(cleanup);

describe('PlanModuleConfigFields', () => {
    it('shows a locked setting on, whatever is saved, and leaves the rest alone', () => {
        const { upload, download } = renderGallery(['qrUploadEnabled']);
        expect(upload).toBeChecked();
        expect(upload).toBeDisabled();
        expect(download).not.toBeChecked();
        expect(download).toBeEnabled();
    });

    it('leaves every setting to the admin when nothing is locked', () => {
        const { upload } = renderGallery([]);
        expect(upload).not.toBeChecked();
        expect(upload).toBeEnabled();
    });
});
```

The event page. In `lib/adminEvents.test.ts`, lines 181-188, replace

```ts
    it('attaches each module its own settings', () => {
        const rows = eventModuleRows({
            modules: [{ moduleKey: 'schedule', enabled: true, source: 'PLAN' }],
            moduleGrants: [],
            moduleConfigs: [SECTIONS, QR],
        });
        expect(rows[0].configs).toEqual([SECTIONS]);
    });
```

with

```ts
    it('attaches each module its own settings', () => {
        const rows = eventModuleRows({
            modules: [{ moduleKey: 'schedule', enabled: true, source: 'PLAN' }],
            moduleGrants: [],
            moduleConfigs: [SECTIONS, QR],
        });
        expect(rows[0].configs).toEqual([SECTIONS]);
    });

    it.each<[string, AdminEventModuleSource, AdminEventModuleSource, string[]]>([
        ['has a gallery and no Posts', 'PLAN', 'NONE', ['qrUploadEnabled']],
        ['was granted a gallery and has no Posts', 'ADMIN_GRANT', 'NONE', ['qrUploadEnabled']],
        ['has both', 'PLAN', 'PLAN', []],
        ['was granted Posts', 'PLAN', 'ADMIN_GRANT', []],
        ['has no gallery', 'NONE', 'NONE', []],
    ])('locks guest upload on by the modules the event holds: it %s', (_name, gallery, posts, expected) => {
        const rows = eventModuleRows({
            modules: [
                { moduleKey: 'gallery', enabled: gallery !== 'NONE', source: gallery },
                { moduleKey: 'posts', enabled: posts !== 'NONE', source: posts },
            ],
            moduleGrants: [],
            moduleConfigs: [QR],
        });
        expect(rows.map((row) => row.lockedOnKeys)).toEqual([expected, []]);
    });
```

In the same file, line 31, replace

```ts
import type { AdminEventDetailDto, AdminEventModuleConfig } from '@/lib/api/types';
```

with

```ts
import type { AdminEventDetailDto, AdminEventModuleConfig, AdminEventModuleSource } from '@/lib/api/types';
```

In `components/admin/events/EventModuleConfigItem.test.tsx`, lines 56-58, replace

```tsx
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        expect(onEdit).toHaveBeenCalledWith('vendors', 'allowedTypes');
    });
});
```

with

```tsx
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        expect(onEdit).toHaveBeenCalledWith('vendors', 'allowedTypes');
    });

    it('says On, with nothing to edit, for a setting that counts as on whatever is saved', () => {
        const upload: AdminEventModuleConfig = {
            moduleKey: 'gallery',
            configKey: 'qrUploadEnabled',
            kind: 'FLAG',
            planValue: true,
            effectiveValue: false,
            override: { ...OVERRIDE, value: null, enabled: false },
        };
        const { container } = withIntl(<EventModuleConfigItem config={upload} lockedOn editable onEditAction={vi.fn()} />);
        expect(container).toHaveTextContent(/^Guest QR uploadOn$/);
        expect(screen.queryByRole('button')).toBeNull();
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run lib/planModuleConfig.test.ts lib/planModuleGrid.test.ts lib/adminEvents.test.ts components/admin/plans components/admin/events`
Expected: `lockedOnKeys is not a function`, the gallery cell without its `lockedOnKeys`, "Guest QR upload Off", an upload switch that is
off and enabled, event rows without `lockedOnKeys`, and an event setting that says Off with "Admin" and "Edit".

- [ ] **Step 3: Write the code**

In `lib/planModuleConfig.ts`, line 136, replace

```ts
export function knownConfigFields(moduleKey: ModuleKey): KnownConfigField[] {
```

with

```ts
// Settings that count as on whatever the plan says. On an event with a gallery and no Posts, the QR code is the only
// way in for photos, so the server always lets guests upload there.
export function lockedOnKeys(moduleKey: ModuleKey, planModuleKeys: ModuleKey[]): string[] {
    return moduleKey === 'gallery' && !planModuleKeys.includes('posts') ? ['qrUploadEnabled'] : [];
}

export function knownConfigFields(moduleKey: ModuleKey): KnownConfigField[] {
```

In `lib/planModuleGrid.ts`, line 9, replace

```ts
import type { ConfigObject } from '@/lib/planModuleConfig';
```

with

```ts
import { type ConfigObject, lockedOnKeys } from '@/lib/planModuleConfig';
```

In the same file, line 13, replace

```ts
    | { planId: string; moduleKey: string; kind: 'included'; config: ConfigObject; seedConfig: ConfigObject }
```

with

```ts
    // lockedOnKeys: the settings that count as on whatever `config` says.
    | { planId: string; moduleKey: string; kind: 'included'; config: ConfigObject; seedConfig: ConfigObject; lockedOnKeys: string[] }
```

In the same file, lines 78-80, replace

```ts
            if (plan.moduleKeys.includes(module.moduleKey)) {
                return { planId: plan.id, moduleKey: module.moduleKey, kind: 'included', config, seedConfig };
            }
```

with

```ts
            if (plan.moduleKeys.includes(module.moduleKey)) {
                return {
                    planId: plan.id,
                    moduleKey: module.moduleKey,
                    kind: 'included',
                    config,
                    seedConfig,
                    lockedOnKeys: lockedOnKeys(module.moduleKey, plan.moduleKeys),
                };
            }
```

In `hooks/usePlanModuleCellDraft.ts`, lines 17-18, replace

```ts
    limitedKeysFromDraft,
    mergeConfigDraft,
```

with

```ts
    limitedKeysFromDraft,
    lockedOnKeys,
    mergeConfigDraft,
```

In the same file, lines 143-144, replace

```ts
        limitedKeys,
        handleLimitModeChange,
```

with

```ts
        limitedKeys,
        lockedOnKeys: lockedOnKeys(cell.moduleKey, plan.moduleKeys),
        handleLimitModeChange,
```

In `components/admin/plans/PlanModuleConfigField.tsx`, lines 17-19, replace

```tsx
    limited,
    error,
    onLimitModeChangeAction,
```

with

```tsx
    limited,
    lockedOn = false,
    error,
    onLimitModeChangeAction,
```

In the same file, lines 26-27, replace

```tsx
    limited: boolean;
    error?: string;
```

with

```tsx
    limited: boolean;
    // A switch that counts as on whatever is saved.
    lockedOn?: boolean;
    error?: string;
```

In the same file, lines 65-66, replace

```tsx
                    checked={value === 'true'}
                    onCheckedChangeAction={handleSwitchChange}
```

with

```tsx
                    checked={lockedOn || value === 'true'}
                    disabled={lockedOn}
                    onCheckedChangeAction={handleSwitchChange}
```

In `components/admin/plans/PlanModuleConfigFields.tsx`, lines 10-12, replace

```tsx
    limitedKeys,
    errors,
    onLimitModeChangeAction,
```

with

```tsx
    limitedKeys,
    lockedOnKeys,
    errors,
    onLimitModeChangeAction,
```

In the same file, lines 19-20, replace

```tsx
    limitedKeys: string[];
    errors: Record<string, string>;
```

with

```tsx
    limitedKeys: string[];
    lockedOnKeys: string[];
    errors: Record<string, string>;
```

In the same file, lines 35-36, replace

```tsx
                    limited={limitedKeys.includes(field.key)}
                    error={errors[field.key]}
```

with

```tsx
                    limited={limitedKeys.includes(field.key)}
                    lockedOn={lockedOnKeys.includes(field.key)}
                    error={errors[field.key]}
```

In `components/admin/plans/PlanModuleConfigPopover.tsx`, lines 60-61, replace

```tsx
                                    limitedKeys={draft.limitedKeys}
                                    errors={draft.fieldErrors}
```

with

```tsx
                                    limitedKeys={draft.limitedKeys}
                                    lockedOnKeys={draft.lockedOnKeys}
                                    errors={draft.fieldErrors}
```

In `components/admin/plans/PlanModuleGridCell.tsx`, line 29, replace

```tsx
    const settings = configSummary(cell.moduleKey, cell.config, labels);
```

with

```tsx
    const lockedOn = cell.kind === 'included' ? Object.fromEntries(cell.lockedOnKeys.map((key) => [key, true])) : {};
    const settings = configSummary(cell.moduleKey, { ...cell.config, ...lockedOn }, labels);
```

In `lib/adminEvents.ts`, lines 211-214, replace

```ts
export type EventModuleRow = AdminEventDetailDto['modules'][number] & {
    grant: AdminEventDetailDto['moduleGrants'][number] | null;
    configs: AdminEventModuleConfig[];
};
```

with

```ts
export type EventModuleRow = AdminEventDetailDto['modules'][number] & {
    grant: AdminEventDetailDto['moduleGrants'][number] | null;
    configs: AdminEventModuleConfig[];
    // The settings that count as on whatever `configs` says.
    lockedOnKeys: string[];
};
```

In the same file, lines 227-232, replace

```ts
    const grants = new Map(event.moduleGrants.map((grant) => [grant.moduleKey, grant]));
    return event.modules.map((module) => ({
        ...module,
        grant: grants.get(module.moduleKey) ?? null,
        configs: event.moduleConfigs.filter((config) => config.moduleKey === module.moduleKey).sort(byFieldOrder(module.moduleKey)),
    }));
```

with

```ts
    const grants = new Map(event.moduleGrants.map((grant) => [grant.moduleKey, grant]));
    const held = event.modules.filter((module) => module.source !== 'NONE').map((module) => module.moduleKey);
    return event.modules.map((module) => ({
        ...module,
        grant: grants.get(module.moduleKey) ?? null,
        configs: event.moduleConfigs.filter((config) => config.moduleKey === module.moduleKey).sort(byFieldOrder(module.moduleKey)),
        lockedOnKeys: held.includes(module.moduleKey) ? lockedOnKeys(module.moduleKey, held) : [],
    }));
```

In the same file, line 14, replace

```ts
import { knownConfigFields } from '@/lib/planModuleConfig';
```

with

```ts
import { knownConfigFields, lockedOnKeys } from '@/lib/planModuleConfig';
```

In `components/admin/events/EventModuleConfigItem.tsx`, lines 11-17, replace

```tsx
export function EventModuleConfigItem({
    config,
    editable,
    onEditAction,
}: {
    config: AdminEventModuleConfig;
    editable: boolean;
```

with

```tsx
export function EventModuleConfigItem({
    config,
    lockedOn = false,
    editable,
    onEditAction,
}: {
    config: AdminEventModuleConfig;
    // Counts as on whatever is saved, so there is nothing to change.
    lockedOn?: boolean;
    editable: boolean;
```

In the same file, lines 33-37, replace

```tsx
                {formatValue(config, config.effectiveValue)}
            </span>

            {/* Admin change */}
            {config.override && (
```

with

```tsx
                {formatValue(config, lockedOn || config.effectiveValue)}
            </span>

            {/* Admin change */}
            {config.override && !lockedOn && (
```

In the same file, line 47, replace

```tsx
            {editable && (
```

with

```tsx
            {editable && !lockedOn && (
```

In `components/admin/events/EventModuleRow.tsx`, line 103, replace

```tsx
                            <EventModuleConfigItem key={config.configKey} config={config} editable={editable} onEditAction={onEditConfigAction} />
```

with

```tsx
                            <EventModuleConfigItem
                                key={config.configKey}
                                config={config}
                                lockedOn={row.lockedOnKeys.includes(config.configKey)}
                                editable={editable}
                                onEditAction={onEditConfigAction}
                            />
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run lib/planModuleConfig.test.ts lib/planModuleGrid.test.ts lib/adminEvents.test.ts hooks/usePlanModuleCellDraft.test.tsx components/admin/plans components/admin/events && npx tsc --noEmit`
Expected: every test passes, no type errors.

- [ ] **Step 5: Commit**

```bash
git add lib/planModuleConfig.ts lib/planModuleConfig.test.ts lib/planModuleGrid.ts lib/planModuleGrid.test.ts lib/adminEvents.ts lib/adminEvents.test.ts hooks/usePlanModuleCellDraft.ts hooks/usePlanModuleCellDraft.test.tsx components/admin/plans/PlanModuleConfigField.tsx components/admin/plans/PlanModuleConfigFields.tsx components/admin/plans/PlanModuleConfigFields.test.tsx components/admin/plans/PlanModuleConfigPopover.tsx components/admin/plans/PlanModuleGridCell.tsx components/admin/plans/PlanModuleGridCell.test.tsx components/admin/events/EventModuleConfigItem.tsx components/admin/events/EventModuleConfigItem.test.tsx components/admin/events/EventModuleRow.tsx
git commit -m "Lock guest upload on for plans without Posts" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E12: Refusals, notices and the Members limit in the modules grid

A module's confirmation shows what the save changes on the plan's other modules and the notices of the plan as it would leave it, and
stays open with the reasons when the save is refused. `storedModules` works out the modules the server will keep, so neither speaks of a
plan that won't exist.

Posts opens a plan to guests. A plan without a member limit then has to say whether it wants one: Members shows under "Included in plan",
nothing is picked and Save stays off until it is. "Up to" sends the number before anything else. "Unlimited" sends nothing, because the plan
has no limit already. The plan's modules go second and the module's settings last, so a refusal leaves nothing half saved but a member
number, which means nothing without Posts. Pressing Save again sends the same number again, which changes nothing. The server takes a
module's settings whether or not the module is on the plan (`PlanTierModuleConfigService.patch`), so the order is safe for a module that was
just taken off.

**Files:**
- Modify: `lib/includedModules.ts` (made in D1), `lib/includedModules.test.ts`
- Modify: `hooks/usePlanModuleCellDraft.ts:7, 10, 27-33, 38, 75-76, 106-132, 141-142`, `hooks/usePlanModuleGrid.ts:50-52, 80-82`
- Modify: `components/admin/plans/PlanModuleConfigPopover.tsx:7-29, 53-55, 78-79, 109`, `components/admin/plans/PlanModuleGrid.tsx:94-95`
- Modify: `components/admin/plans/PlanModuleChangeList.tsx:3-28`
- Create: `components/admin/plans/PlanModuleConfigPopover.test.tsx`
- Test: `lib/includedModules.test.ts`, `hooks/usePlanModuleCellDraft.test.tsx`, `components/admin/plans/PlanModuleConfigPopover.test.tsx`

Needs D1, D3, E2, E3, E4, E11.

- [ ] **Step 1: Write the failing tests**

In `lib/includedModules.test.ts`, line 3, replace

```ts
import { bringerOf, withIncludedModules } from '@/lib/includedModules';
```

with

```ts
import { bringerOf, storedModules, withIncludedModules } from '@/lib/includedModules';
```

In the same file, at its end, replace

```ts
        expect(bringerOf('posts', ['posts', 'save_my_date'])).toBeNull();
    });
});
```

with

```ts
        expect(bringerOf('posts', ['posts', 'save_my_date'])).toBeNull();
    });
});

describe('storedModules', () => {
    it.each([
        ['adds what a new module brings', ['wishbook'], ['wishbook', 'posts'], ['wishbook', 'posts', 'gallery', 'schedule']],
        ['takes Schedule and RSVP off with the last module that brings them', ['save_my_date', 'schedule', 'rsvp'], ['schedule', 'rsvp'], []],
        ['keeps the gallery when Posts goes', ['posts', 'gallery', 'schedule'], ['gallery', 'schedule'], ['gallery']],
        ['keeps Schedule while the other one stays', ['posts', 'save_my_date'], ['save_my_date'], ['save_my_date', 'schedule', 'rsvp']],
        ['leaves a plan that had neither alone', ['schedule', 'wishbook'], ['schedule'], ['schedule']],
    ])('%s', (_name, before, requested, expected) => {
        expect(storedModules(before, requested)).toEqual(expected);
    });
});
```

In `hooks/usePlanModuleCellDraft.test.tsx`, line 12, replace

```tsx
vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));
```

with

```tsx
const readPlansAgain = vi.fn().mockResolvedValue(undefined);
vi.mock('@refinedev/core', () => ({ useInvalidate: () => readPlansAgain }));
```

In the same file, at the end D3 gave it, replace

```tsx
        expect(apiPut).toHaveBeenCalledWith('/api/admin/plan-tiers/p1/modules', { moduleKeys: ['posts', 'schedule'] });
    });
});
```

with

```tsx
        expect(apiPut).toHaveBeenCalledWith('/api/admin/plan-tiers/p1/modules', { moduleKeys: ['posts', 'schedule'] });
    });
});

describe('usePlanModuleCellDraft confirming a save', () => {
    const invitation = { planId: 'p1', moduleKey: 'save_my_date', kind: 'included', config: {}, seedConfig: {} } as EditableCell;
    const onPlan = { id: 'p1', name: 'Plus', moduleKeys: ['save_my_date', 'schedule', 'rsvp', 'gallery'] } as PlanTierResponseDto;

    it('holds the plan as it is and as the save would leave it', () => {
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell: invitation, plan: onPlan, onSavedAction: vi.fn() }), { wrapper });
        act(() => result.current.handleIncludedChange(false));
        act(() => result.current.requestSave());
        expect(result.current.pending?.planBefore.moduleKeys).toEqual(onPlan.moduleKeys);
        expect(result.current.pending?.planAfter.moduleKeys).toEqual(['gallery']);
    });

    it('holds the settings on both sides, and leaves the modules alone when only a setting changes', () => {
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell, plan, onSavedAction: vi.fn() }), { wrapper });
        act(() => result.current.handleLimitValueChange('maxVendors', '2'));
        act(() => result.current.requestSave());
        expect(result.current.pending?.planBefore.moduleConfigs).toEqual({ vendors: VENDORS_CONFIG });
        expect(result.current.pending?.planAfter).toMatchObject({ moduleKeys: ['vendors'], moduleConfigs: { vendors: { maxVendors: 2 } } });
    });

    it('stays open when the save is refused, reads the plans again, and forgets the error on the next one', async () => {
        const onSavedAction = vi.fn();
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell: invitation, plan: onPlan, onSavedAction }), { wrapper });
        act(() => result.current.handleIncludedChange(false));
        act(() => result.current.requestSave());
        apiPut.mockRejectedValueOnce(new Error('refused'));
        readPlansAgain.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(result.current.pending).not.toBeNull();
        expect(onSavedAction).not.toHaveBeenCalled();
        expect(readPlansAgain).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(result.current.error).toEqual(new Error('refused')));

        act(() => result.current.cancelSave());
        act(() => result.current.requestSave());
        await waitFor(() => expect(result.current.error).toBeNull());
    });

    it('saves the modules before the settings, and no setting once the modules are refused', async () => {
        const off = { ...cell, kind: 'excluded', unlock: null } as EditableCell;
        const { result } = renderHook(() => usePlanModuleCellDraft({ cell: off, plan: { ...plan, moduleKeys: ['posts'] }, onSavedAction: vi.fn() }), {
            wrapper,
        });
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleLimitValueChange('maxVendors', '2'));
        act(() => result.current.requestSave());

        apiPatch.mockClear();
        apiPut.mockClear();
        apiPut.mockRejectedValueOnce(new Error('refused'));
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch).not.toHaveBeenCalled();

        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPut).toHaveBeenLastCalledWith('/api/admin/plan-tiers/p1/modules', { moduleKeys: ['posts', 'vendors'] });
        expect(apiPatch.mock.calls.map(([path]) => path)).toEqual(['/api/admin/plan-tiers/p1/modules/vendors']);
        expect(apiPatch.mock.invocationCallOrder[0]).toBeGreaterThan(apiPut.mock.invocationCallOrder[1]);
    });
});

describe('usePlanModuleCellDraft putting Posts on a plan', () => {
    const posts = { planId: 'p1', moduleKey: 'posts', kind: 'excluded', config: {}, seedConfig: {} } as EditableCell;

    function openPosts(maxMembers: number | null, open: EditableCell = posts, moduleKeys = ['wishbook']) {
        const wishes = { id: 'p1', name: 'Plus', moduleKeys, maxMembers } as PlanTierResponseDto;
        return renderHook(() => usePlanModuleCellDraft({ cell: open, plan: wishes, onSavedAction: vi.fn() }), { wrapper }).result;
    }

    it('asks for a member limit, and holds the save back until there is one', () => {
        const result = openPosts(null);
        expect(result.current.members).toBeNull();

        act(() => result.current.handleIncludedChange(true));
        expect(result.current.members).toEqual({ limited: null, amount: '' });
        expect(result.current.canSave).toBe(false);

        act(() => result.current.handleMembersChange({ limited: true, amount: '' }));
        expect(result.current.canSave).toBe(false);
        act(() => result.current.handleMembersChange({ limited: true, amount: '80' }));
        expect(result.current.canSave).toBe(true);
        act(() => result.current.handleMembersChange({ limited: false, amount: '80' }));
        expect(result.current.canSave).toBe(true);

        act(() => result.current.handleIncludedChange(false));
        expect(result.current.members).toBeNull();
        expect(result.current.canSave).toBe(false);
    });

    it('asks nothing of a plan that has a number, or has Posts already', () => {
        const numbered = openPosts(80);
        act(() => numbered.current.handleIncludedChange(true));
        expect(numbered.current.members).toBeNull();
        expect(numbered.current.canSave).toBe(true);

        const unlimited = openPosts(null, { ...posts, kind: 'included' } as EditableCell, ['posts']);
        expect(unlimited.current.members).toBeNull();
    });

    it('sends the number first, then the modules', async () => {
        const result = openPosts(null);
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleMembersChange({ limited: true, amount: '80' }));
        act(() => result.current.requestSave());
        expect(result.current.pending?.planAfter.maxMembers).toBe(80);

        apiPatch.mockClear();
        apiPut.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch.mock.calls).toEqual([['/api/admin/plan-tiers/p1', { maxMembers: 80 }]]);
        expect(apiPut.mock.calls).toEqual([['/api/admin/plan-tiers/p1/modules', { moduleKeys: ['wishbook', 'posts'] }]]);
        expect(apiPatch.mock.invocationCallOrder[0]).toBeLessThan(apiPut.mock.invocationCallOrder[0]);
    });

    it('sends no member limit for Unlimited', async () => {
        const result = openPosts(null);
        act(() => result.current.handleIncludedChange(true));
        act(() => result.current.handleMembersChange({ limited: false, amount: '' }));
        act(() => result.current.requestSave());

        apiPatch.mockClear();
        apiPut.mockClear();
        await act(async () => {
            await result.current.confirmSave();
        });
        expect(apiPatch).not.toHaveBeenCalled();
        expect(apiPut).toHaveBeenCalledTimes(1);
    });
});
```

In the same file, line 2, replace

```tsx
import { act, renderHook } from '@testing-library/react';
```

with

```tsx
import { act, renderHook, waitFor } from '@testing-library/react';
```

Create `components/admin/plans/PlanModuleConfigPopover.test.tsx`:

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { PlanModuleConfigPopover } from '@/components/admin/plans/PlanModuleConfigPopover';
import type { EditableCell } from '@/hooks/usePlanModuleCellDraft';
import messages from '@/messages/en.json';

const api = vi.hoisted(() => ({ get: vi.fn().mockResolvedValue([]), patch: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({ ...(await importOriginal<object>()), api }));
vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));

function openCell(moduleKey: string, moduleKeys: string[]) {
    const plan = eventPlanFixture({ id: 'p1', name: 'Wishes', moduleKeys, maxMembers: null });
    const kind = moduleKeys.includes(moduleKey) ? 'included' : 'excluded';
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={messages}>
                <PlanModuleConfigPopover
                    cell={{ planId: 'p1', moduleKey, kind, config: {}, seedConfig: {}, lockedOnKeys: [] } as EditableCell}
                    plan={plan}
                    plans={[plan]}
                    modules={[]}
                    moduleName={moduleKey}
                    anchor={document.body}
                    onCloseAction={vi.fn()}
                />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const toggleIncluded = () => fireEvent.click(screen.getByRole('switch', { name: 'Included in plan' }));
const saveButton = () => screen.getByRole('button', { name: 'Save' });
const membersField = () => screen.queryByRole('group', { name: 'Members' });
const pickMembers = (mode: string) => fireEvent.click(within(membersField()!).getByRole('radio', { name: mode }));

// The confirmation's list of changes: a name, then the value before and after.
function changeRows() {
    const confirmation = screen.getByRole('heading', { name: /^Save changes to .* for Wishes\?$/ }).closest<HTMLElement>('[role="dialog"]')!;
    return within(within(confirmation).getAllByRole('list')[0])
        .getAllByRole('listitem')
        .map((row) => [...row.children].map((part) => part.textContent));
}

afterEach(cleanup);

describe('PlanModuleConfigPopover', () => {
    it('asks for Members when Posts goes on, and lists everything the save changes', async () => {
        openCell('posts', ['wishbook']);
        expect(membersField()).toBeNull();

        toggleIncluded();
        for (const radio of within(membersField()!).getAllByRole('radio')) expect(radio).not.toBeChecked();
        expect(saveButton()).toBeDisabled();

        pickMembers('Up to');
        expect(saveButton()).toBeDisabled();
        fireEvent.change(screen.getByRole('spinbutton', { name: 'Members' }), { target: { value: '80' } });
        fireEvent.click(saveButton());

        expect(await screen.findByText('Gallery')).toBeInTheDocument();
        expect(changeRows()).toEqual([
            ['Included', 'No', 'Yes'],
            ['Gallery', 'No', 'Yes'],
            ['Schedule', 'No', 'Yes'],
            ['Members', '80'],
        ]);
    });

    it('leaves Members out of the list for Unlimited', async () => {
        openCell('posts', ['wishbook', 'gallery', 'schedule']);
        toggleIncluded();
        pickMembers('Unlimited');
        fireEvent.click(saveButton());
        await screen.findByText('Included');
        expect(changeRows()).toEqual([['Included', 'No', 'Yes']]);
    });

    it('lists what leaves with the invitation', async () => {
        openCell('save_my_date', ['save_my_date', 'schedule', 'rsvp', 'gallery']);
        toggleIncluded();
        fireEvent.click(saveButton());
        await screen.findByText('Included');
        expect(changeRows()).toEqual([
            ['Included', 'Yes', 'No'],
            ['Schedule', 'Yes', 'No'],
            ['RSVP', 'Yes', 'No'],
        ]);
    });
});
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run lib/includedModules.test.ts hooks/usePlanModuleCellDraft.test.tsx components/admin/plans/PlanModuleConfigPopover.test.tsx`
Expected: `storedModules is not a function`, `planBefore` is undefined, the refused save rejects out of `confirmSave`, the settings are sent
before the modules, `members` is undefined, no Members group in the popover, and only "Included" in the list of changes.

- [ ] **Step 3: Write the code**

In `lib/includedModules.ts`, replace

```ts
// The module on the plan that brings this one, null when none does.
```

with

```ts
function hasBringer(keys: ModuleKey[]): boolean {
    return Object.keys(INCLUDED_MODULES).some((bringer) => keys.includes(bringer));
}

// The modules a plan has after a save that asks for `requested`. Mirrors onPlan in guestwall-be's IncludedModules: Schedule
// and RSVP leave with the last module that brings them, the gallery stays.
export function storedModules(before: ModuleKey[], requested: ModuleKey[]): ModuleKey[] {
    const stored = withIncludedModules(requested);
    return hasBringer(before) && !hasBringer(requested) ? stored.filter((key) => key !== 'schedule' && key !== 'rsvp') : stored;
}

// The module on the plan that brings this one, null when none does.
```

In `hooks/usePlanModuleCellDraft.ts`, now with D3's import, replace

```ts
import { bringerOf } from '@/lib/includedModules';
```

with

```ts
import { bringerOf, storedModules } from '@/lib/includedModules';
```

In the same file, line 7, replace

```ts
import { useSetPlanModules } from '@/hooks/useAdmin';
```

with

```ts
import { useSetPlanModules, useUpdatePlanTier } from '@/hooks/useAdmin';
```

In the same file, line 10, replace

```ts
import type { PartnerRole, PlanTierResponseDto } from '@/lib/api/types';
```

with

```ts
import { type LimitDraft, membersValue, NEW_PLAN_LIMITS } from '@/lib/adminPlanLimits';
import type { ModuleKey, PartnerRole, PlanTierResponseDto } from '@/lib/api/types';
```

In the same file, lines 27-33, replace

```ts
export type PendingCellSave = {
    includedBefore: boolean;
    includedAfter: boolean;
    configBefore: ConfigObject;
    configAfter: ConfigObject;
    changes: ConfigChange[];
};
```

with

```ts
export type PendingCellSave = {
    includedBefore: boolean;
    includedAfter: boolean;
    configBefore: ConfigObject;
    configAfter: ConfigObject;
    changes: ConfigChange[];
    // The cell's module, and what the save asks all the plan's modules to be.
    moduleKey: ModuleKey;
    moduleKeys: ModuleKey[];
    // The member limit the save sets, null when it sets none.
    maxMembers: number | null;
    // The plan as it is and as the save would leave it, with this module's settings.
    planBefore: PlanTierResponseDto;
    planAfter: PlanTierResponseDto;
};
```

In the same file, line 38, replace

```ts
    const setPlanModules = useSetPlanModules();
```

with

```ts
    const setPlanModules = useSetPlanModules();
    const updatePlan = useUpdatePlanTier();
```

In the same file, lines 75-76, replace

```ts
    const includedChanged = included !== (cell.kind === 'included');
    const canSave = Object.keys(fieldErrors).length === 0 && (changes.length > 0 || includedChanged);
```

with

```ts
    const includedChanged = included !== (cell.kind === 'included');

    // Posts opens the plan to guests, so a plan without a member limit must say whether it wants one.
    const [membersDraft, setMembersDraft] = useState<LimitDraft>(NEW_PLAN_LIMITS.members);
    const members = cell.moduleKey === 'posts' && included && includedChanged && plan.maxMembers === null ? membersDraft : null;
    const maxMembers = members && membersValue(members);
    const canSave = Object.keys(fieldErrors).length === 0 && maxMembers !== undefined && (changes.length > 0 || includedChanged);
```

In the same file, lines 106-132, replace

```ts
    const requestSave = useCallback(() => {
        if (!canSave) return;
        setPending({
            includedBefore: cell.kind === 'included',
            includedAfter: included,
            configBefore: cell.config,
            configAfter,
            changes,
        });
    }, [canSave, cell.config, cell.kind, changes, configAfter, included]);

    const cancelSave = useCallback(() => setPending(null), []);

    const confirmSave = useCallback(async () => {
        if (!pending) return;
        if (pending.changes.length > 0) {
            await updateConfig.mutateAsync({ planId: plan.id, moduleKey: cell.moduleKey, input: { defaultConfig: pending.configAfter } });
        }
        if (pending.includedBefore !== pending.includedAfter) {
            const moduleKeys = pending.includedAfter ? [...plan.moduleKeys, cell.moduleKey] : plan.moduleKeys.filter((key) => key !== cell.moduleKey);
            await setPlanModules.mutateAsync({ planId: plan.id, moduleKeys });
        }
        // The grid reads plans from Refine's list, not the cache the mutations update.
        await invalidate({ resource: 'plan-tiers', dataProviderName: 'plan-tiers', invalidates: ['list'] });
        setPending(null);
        onSavedAction();
    }, [cell.moduleKey, invalidate, onSavedAction, pending, plan.id, plan.moduleKeys, setPlanModules, updateConfig]);
```

with

```ts
    const requestSave = useCallback(() => {
        if (!canSave) return;
        updatePlan.reset();
        setPlanModules.reset();
        updateConfig.reset();
        const moduleKeys = included ? [...new Set([...plan.moduleKeys, cell.moduleKey])] : plan.moduleKeys.filter((key) => key !== cell.moduleKey);
        setPending({
            includedBefore: cell.kind === 'included',
            includedAfter: included,
            configBefore: cell.config,
            configAfter,
            changes,
            moduleKey: cell.moduleKey,
            moduleKeys,
            maxMembers,
            planBefore: { ...plan, moduleConfigs: { [cell.moduleKey]: cell.config } },
            planAfter: {
                ...plan,
                maxMembers: maxMembers ?? plan.maxMembers,
                // The plan's modules are sent, and filled in by the server, only when this one goes on or off.
                moduleKeys: includedChanged ? storedModules(plan.moduleKeys, moduleKeys) : plan.moduleKeys,
                moduleConfigs: { [cell.moduleKey]: configAfter },
            },
        });
    }, [
        canSave,
        cell.config,
        cell.kind,
        cell.moduleKey,
        changes,
        configAfter,
        included,
        includedChanged,
        maxMembers,
        plan,
        setPlanModules,
        updateConfig,
        updatePlan,
    ]);

    const cancelSave = useCallback(() => setPending(null), []);

    const confirmSave = useCallback(async () => {
        if (!pending) return;
        let isRefused = false;
        try {
            // The member limit goes first: without Posts it means nothing, so refused modules leave nothing half saved.
            if (pending.maxMembers !== null) await updatePlan.mutateAsync({ id: plan.id, input: { maxMembers: pending.maxMembers } });
            if (pending.includedBefore !== pending.includedAfter) {
                await setPlanModules.mutateAsync({ planId: plan.id, moduleKeys: pending.moduleKeys });
            }
            if (pending.changes.length > 0) {
                await updateConfig.mutateAsync({ planId: plan.id, moduleKey: cell.moduleKey, input: { defaultConfig: pending.configAfter } });
            }
        } catch {
            isRefused = true;
        }
        // The grid reads plans from Refine's list, not the cache the mutations update. What went before a refusal is saved too.
        await invalidate({ resource: 'plan-tiers', dataProviderName: 'plan-tiers', invalidates: ['list'] });
        // The confirmation stays open and says why.
        if (isRefused) return;
        setPending(null);
        onSavedAction();
    }, [cell.moduleKey, invalidate, onSavedAction, pending, plan.id, setPlanModules, updateConfig, updatePlan]);
```

In the same file, lines 141-142, replace

```ts
        isSaving: updateConfig.isPending || setPlanModules.isPending,
        error: updateConfig.error ?? setPlanModules.error ?? null,
```

with

```ts
        isSaving: updatePlan.isPending || setPlanModules.isPending || updateConfig.isPending,
        error: updatePlan.error ?? setPlanModules.error ?? updateConfig.error ?? null,
        // The Members limit to ask for, null when there is nothing to ask.
        members,
        handleMembersChange: setMembersDraft,
```

In `hooks/usePlanModuleGrid.ts`, lines 50-52, replace

```ts
    );

    const toggleShowHidden = useCallback(() => setShowHidden((current) => !current), []);
```

with

```ts
    );
    const supportedModules = useMemo(() => grid.rows.filter((row) => row.applicability !== 'UNSUPPORTED').map((row) => row.module), [grid.rows]);

    const toggleShowHidden = useCallback(() => setShowHidden((current) => !current), []);
```

In the same file, lines 80-82, replace

```ts
    return {
        grid,
        showHidden,
```

with

```ts
    return {
        grid,
        supportedModules,
        showHidden,
```

In `components/admin/plans/PlanModuleGrid.tsx`, lines 94-95 (the second one is D3's), replace

```tsx
                    plan={grid.openCellPlan}
                    modules={modules}
```

with

```tsx
                    plan={grid.openCellPlan}
                    plans={plans}
                    modules={grid.supportedModules}
```

In `components/admin/plans/PlanModuleChangeList.tsx`, lines 7-28, replace

```tsx
export function PlanModuleChangeList({ pending }: { pending: PendingCellSave | null }) {
    const t = useTranslations('AdminPage.plans.grid.cell');

    if (!pending) return null;
    const rows = [
        ...(pending.includedBefore !== pending.includedAfter
            ? [{ key: t('included'), before: pending.includedBefore ? t('yes') : t('no'), after: pending.includedAfter ? t('yes') : t('no') }]
            : []),
        ...pending.changes,
    ];

    return (
        <ul className="space-y-1.5 text-sm">
            {rows.map((row) => (
                <li key={row.key} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold text-ink">{row.key}</span>
                    <span className="text-xs text-ink-faint line-through">{row.before}</span>
                    <span className="text-xs text-ink">{row.after}</span>
                </li>
            ))}
        </ul>
    );
}
```

with

```tsx
// What a save of one cell changes: the module itself, the modules that come or go with it, the member limit and the settings.
export function PlanModuleChangeList({ pending, moduleLabel }: { pending: PendingCellSave; moduleLabel: (moduleKey: string) => { name: string } }) {
    const t = useTranslations('AdminPage');
    const locale = useLocale();

    const onOff = (key: string, isOn: boolean) => ({
        key,
        before: t(isOn ? 'plans.grid.cell.no' : 'plans.grid.cell.yes'),
        after: t(isOn ? 'plans.grid.cell.yes' : 'plans.grid.cell.no'),
    });
    const before = pending.planBefore.moduleKeys;
    const after = pending.planAfter.moduleKeys;
    // This module first, then the others.
    const changedKeys = [...new Set([...before, ...after])].filter((key) => before.includes(key) !== after.includes(key));
    const others = changedKeys.filter((key) => key !== pending.moduleKey);

    const rows: { key: string; before: string | null; after: string }[] = [
        ...(pending.includedBefore !== pending.includedAfter ? [onOff(t('plans.grid.cell.included'), pending.includedAfter)] : []),
        ...others.map((key) => onOff(moduleLabel(key).name, after.includes(key))),
        // A plan without Posts had no number that meant anything, so there is no value before.
        ...(pending.maxMembers !== null ? [{ key: t('fields.maxMembers'), before: null, after: pending.maxMembers.toLocaleString(locale) }] : []),
        ...pending.changes,
    ];

    return (
        <ul className="space-y-1.5 text-sm">
            {rows.map((row) => (
                <li key={row.key} className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold text-ink">{row.key}</span>
                    {row.before !== null && <span className="text-xs text-ink-faint line-through">{row.before}</span>}
                    <span className="text-xs text-ink">{row.after}</span>
                </li>
            ))}
        </ul>
    );
}
```

In the same file, lines 3-5, replace

```tsx
import { useTranslations } from 'next-intl';

import type { PendingCellSave } from '@/hooks/usePlanModuleCellDraft';
```

with

```tsx
import { useLocale, useTranslations } from 'next-intl';

import type { PendingCellSave } from '@/hooks/usePlanModuleCellDraft';
```

In `components/admin/plans/PlanModuleConfigPopover.tsx`, as D3 left it, replace

```tsx
import { PlanModuleIncludedSwitch } from '@/components/admin/plans/PlanModuleIncludedSwitch';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { useLocalizedModuleLabel } from '@/hooks/useLocalizedModuleLabel';
import { type EditableCell, usePlanModuleCellDraft } from '@/hooks/usePlanModuleCellDraft';
import { adminErrorMessageKey } from '@/lib/adminUtils';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

export function PlanModuleConfigPopover({
    cell,
    plan,
    modules,
    moduleName,
    anchor,
    onCloseAction,
}: {
    cell: EditableCell;
    plan: PlanTierResponseDto;
    modules: PlatformModuleResponseDto[];
    moduleName: string;
    anchor: HTMLElement;
    onCloseAction: () => void;
}) {
    const t = useTranslations('AdminPage');
    const moduleLabel = useLocalizedModuleLabel(modules);
```

with

```tsx
import { PlanModuleIncludedSwitch } from '@/components/admin/plans/PlanModuleIncludedSwitch';
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { ConfirmActionModal } from '@/components/ui/ConfirmActionModal';
import { type EditableCell, usePlanModuleCellDraft } from '@/hooks/usePlanModuleCellDraft';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import { usePlatformModuleLabel } from '@/hooks/usePlatformModuleLabel';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

export function PlanModuleConfigPopover({
    cell,
    plan,
    plans,
    modules,
    moduleName,
    anchor,
    onCloseAction,
}: {
    cell: EditableCell;
    plan: PlanTierResponseDto;
    // The event type's plans, this one included.
    plans: PlanTierResponseDto[];
    // The modules the event type offers.
    modules: PlatformModuleResponseDto[];
    moduleName: string;
    anchor: HTMLElement;
    onCloseAction: () => void;
}) {
    const t = useTranslations('AdminPage');
    const moduleLabel = usePlatformModuleLabel();
    const { saveNoticeLines } = usePlanNoticeLines(plans, modules);
```

In the same file, line 7, replace

```tsx
import { PlanModuleChangeList } from '@/components/admin/plans/PlanModuleChangeList';
```

with

```tsx
import { PlanLimitField } from '@/components/admin/PlanLimitField';
import { PlanModuleChangeList } from '@/components/admin/plans/PlanModuleChangeList';
```

In the same file, as D3 left it, replace

```tsx
                                onIncludedChangeAction={draft.handleIncludedChange}
                            />
```

with

```tsx
                                onIncludedChangeAction={draft.handleIncludedChange}
                            />

                            {/* Members, asked for when Posts goes on */}
                            {draft.members && (
                                <div className="mt-3">
                                    <PlanLimitField
                                        label={t('fields.maxMembers')}
                                        limit={draft.members}
                                        min={1}
                                        onChangeAction={draft.handleMembersChange}
                                    />
                                </div>
                            )}
```

In the same file, lines 78-79, replace

```tsx
                            {/* Error */}
                            {draft.error && <p className="mt-3 text-xs text-status-danger">{t(`errors.${adminErrorMessageKey(draft.error)}`)}</p>}
```

with

```tsx
                            {/* Error: an open confirmation shows its own */}
                            {!draft.pending && <PlanRequestError error={draft.error} className="mt-3" />}
```

In the same file, line 109, replace

```tsx
                body={<PlanModuleChangeList pending={draft.pending} />}
```

with

```tsx
                body={
                    draft.pending && (
                        <div className="space-y-3">
                            <PlanModuleChangeList pending={draft.pending} moduleLabel={moduleLabel} />
                            <PlanNotices lines={saveNoticeLines(draft.pending.planBefore, draft.pending.planAfter)} />
                            <PlanRequestError error={draft.error} />
                        </div>
                    )
                }
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run lib/includedModules.test.ts hooks/usePlanModuleCellDraft.test.tsx components/admin/plans && npx tsc --noEmit`
Expected: every test passes, no type errors.

- [ ] **Step 5: Commit**

```bash
git add lib/includedModules.ts lib/includedModules.test.ts hooks/usePlanModuleCellDraft.ts hooks/usePlanModuleCellDraft.test.tsx hooks/usePlanModuleGrid.ts components/admin/plans/PlanModuleConfigPopover.tsx components/admin/plans/PlanModuleConfigPopover.test.tsx components/admin/plans/PlanModuleChangeList.tsx components/admin/plans/PlanModuleGrid.tsx
git commit -m "Say why a plan's modules were refused and what a save changes" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E14: The other places that read a plan's guests, date or place

Three places show or compare a member number of a plan that takes no guests, and the admin's "Provision event" form asks for a date and a
place on every plan.

What the server does (`EventService.createForHost`, commit a1d763ac): an event on a plan that needs no date is created without `startAt`,
a `timezone` alone is accepted, an empty place never stops it, and an end without a start is refused (400, code 3008). So the timezone field
stays as it is, and the date is also required once an end is typed.

**Files:**
- Modify: `components/admin/plans/PlanRow.tsx:50-51, 74`, `lib/landingCategories.ts:112`
- Modify: `hooks/useProvisionEventForm.ts:22, 89-90, 101, 107-108, 144-148, 168-172, 229-230, 242`
- Modify: `components/admin/ProvisionEventForm.tsx:137, 180-182, 240-244`, `components/admin/ProvisionEventReview.tsx:39`
- Create: `components/admin/plans/EventTypePlansTable.test.tsx`, `components/admin/ProvisionEventForm.test.tsx`
- Test: `lib/landingCategories.test.ts`, `hooks/useProvisionEventForm.test.tsx`

Needs F5 and F6 of [no-broken-plan-host](2026-12-29-no-broken-plan-host.md): F6 makes `planAsksDate` and `planAsksVenue` in `lib/planTiers.ts`, and lets the invitation ask for a date in
`lib/__fixtures__/planRequirements.ts`. Both answer yes while a plan's requirements are unknown.

- [ ] **Step 1: Write the failing tests**

Create `components/admin/plans/EventTypePlansTable.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { EventTypePlansTable } from '@/components/admin/plans/EventTypePlansTable';
import messages from '@/messages/en.json';

afterEach(cleanup);

it('shows a member limit only for plans with Posts', () => {
    const plans = [
        eventPlanFixture({ id: 'a', name: 'Up to 80', moduleKeys: ['posts'], maxMembers: 80 }),
        eventPlanFixture({ id: 'b', name: 'No limit', moduleKeys: ['posts'], maxMembers: null }),
        eventPlanFixture({ id: 'c', name: 'Wishes', moduleKeys: ['wishbook'], maxMembers: null }),
        eventPlanFixture({ id: 'd', name: 'Old number', moduleKeys: ['gallery'], maxMembers: 80 }),
    ];
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            <EventTypePlansTable
                plans={plans}
                allPlans={plans}
                eventTypes={[]}
                onEditClickAction={vi.fn()}
                onDuplicateClickAction={vi.fn()}
                onSelectEventTypeAction={vi.fn()}
                canReorder={false}
                onMoveAction={vi.fn()}
                onReorderAction={vi.fn()}
            />
        </NextIntlClientProvider>,
    );

    const column = screen.getAllByRole('columnheader').findIndex((header) => header.textContent === 'Members');
    const [, ...rows] = screen.getAllByRole('row') as HTMLTableRowElement[];
    expect(rows.map((row) => row.cells[column].textContent)).toEqual(['80', 'Unlimited', '—Not included', '—Not included']);
});
```

Create `components/admin/ProvisionEventForm.test.tsx`:

```tsx
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { ProvisionEventForm } from '@/components/admin/ProvisionEventForm';
import { ProvisionEventReview } from '@/components/admin/ProvisionEventReview';
import type { ProvisionEventForm as ProvisionEventFormState } from '@/hooks/useProvisionEventForm';
import messages from '@/messages/en.json';

vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: undefined }) }));

// What the two screens read of the form, on one plan.
function formOn(moduleKeys: string[], fields: Partial<ProvisionEventFormState>): ProvisionEventFormState {
    return {
        eventTypes: [],
        eligiblePlans: [],
        selectedEventType: 'WEDDING',
        selectedPlan: eventPlanFixture({ moduleKeys, maxMembers: 80 }),
        planTierCode: 'CLASSIC',
        plansQuery: { isLoading: false },
        duration: { options: [], optionId: '', selectedOption: null, handleChange: vi.fn() },
        vendorSettings: { isSupported: false, changes: [] },
        title: 'Maria & Nikos',
        subtitle: '',
        description: '',
        startAt: '',
        endAt: '',
        timezone: 'Europe/Athens',
        timezoneOptions: ['Europe/Athens'],
        locationName: '',
        locationAddress: '',
        mapsUrl: '',
        visibility: 'PRIVATE',
        fieldError: () => undefined,
        ...fields,
    } as unknown as ProvisionEventFormState;
}

function show(screenElement: React.ReactNode) {
    render(
        <NextIntlClientProvider locale="en" messages={messages}>
            {screenElement}
        </NextIntlClientProvider>,
    );
}

const field = (label: RegExp) => screen.getByLabelText(label);

afterEach(cleanup);

describe('ProvisionEventForm', () => {
    it('asks for the date and the place on a plan that needs them', () => {
        show(<ProvisionEventForm form={formOn(['posts'], { isStartRequired: true, isVenueRequired: true })} />);
        for (const label of [/^Ceremony date/, /^Ceremony location/, /^Address/]) expect(field(label)).toBeRequired();
        expect(screen.getByText('80 members')).toBeInTheDocument();
    });

    it('leaves the member limit out and marks both optional on a plan that needs neither', () => {
        show(<ProvisionEventForm form={formOn(['gallery'], { isStartRequired: false, isVenueRequired: false })} />);
        for (const label of [/^Ceremony date\s*\(optional\)/, /^Ceremony location\s*\(optional\)/, /^Address\s*\(optional\)/]) {
            expect(field(label)).not.toBeRequired();
        }
        expect(screen.queryByText('80 members')).toBeNull();
        expect(screen.getByText('Unlimited storage')).toBeInTheDocument();
    });
});

describe('ProvisionEventReview', () => {
    const host = { id: 'host-1', email: 'host@example.com', firstName: null, lastName: null };

    it('shows the date only when there is one', () => {
        show(<ProvisionEventReview form={formOn(['gallery'], {})} host={host} />);
        expect(screen.queryByText('Ceremony date')).toBeNull();
        cleanup();

        show(<ProvisionEventReview form={formOn(['gallery'], { startAt: '2999-06-01T12:00' })} host={host} />);
        expect(screen.getByText('Ceremony date')).toBeInTheDocument();
    });
});
```

In `lib/landingCategories.test.ts`, line 85, replace

```ts
        ['guests', { maxMembers: 150 }],
```

with

```ts
        ['guests', { moduleKeys: ['posts', 'gallery'], maxMembers: 150 }],
```

In the same file, lines 88-92, replace

```ts
    ])('treats a difference in %s as drift, and names it', (field, difference) => {
        const plans = [
            plan({ code: 'a', eventTypeKey: 'SOCIAL_EVENT', sharedGroupKey: 'g1' }),
            plan({ code: 'b', eventTypeKey: 'REUNION', sharedGroupKey: 'g1', ...difference }),
        ];
```

with

```ts
    ])('treats a difference in %s as drift, and names it', (field, difference) => {
        // Only a plan with posts has a guest number to compare.
        const moduleKeys = field === 'guests' ? ['posts', 'gallery'] : ['gallery'];
        const plans = [
            plan({ code: 'a', eventTypeKey: 'SOCIAL_EVENT', sharedGroupKey: 'g1', moduleKeys }),
            plan({ code: 'b', eventTypeKey: 'REUNION', sharedGroupKey: 'g1', ...difference }),
        ];
```

In the same file, lines 98-99, replace

```ts
    it('names every field that differs, and compares prices only of durations both sell', () => {
        const plans = [
```

with

```ts
    it('shows copies without posts once, whatever their guest numbers say', () => {
        const plans = [
            plan({ code: 'a', eventTypeKey: 'SOCIAL_EVENT', sharedGroupKey: 'g1', maxMembers: 80 }),
            plan({ code: 'b', eventTypeKey: 'REUNION', sharedGroupKey: 'g1', maxMembers: null }),
        ];
        const result = resolveLandingCategoryPlans(plans, ['SOCIAL_EVENT', 'REUNION'], {});
        expect(result.plans.map((p) => p.code)).toEqual(['a']);
        expect(result.driftedGroups).toEqual([]);
    });

    it('names every field that differs, and compares prices only of durations both sell', () => {
        const plans = [
```

In `hooks/useProvisionEventForm.test.tsx`, lines 4-13, replace

```tsx
import { useProvisionEventForm } from '@/hooks/useProvisionEventForm';
import type { AdminProvisionEventRequestDto, PlanTierResponseDto } from '@/lib/api/types';

const mocks = vi.hoisted(() => ({
    moduleKeys: [] as string[],
```

with

```tsx
import { useProvisionEventForm } from '@/hooks/useProvisionEventForm';
import { planRequirementsOf } from '@/lib/__fixtures__/planRequirements';
import type { AdminProvisionEventRequestDto, PlanRequirementsDto, PlanTierResponseDto } from '@/lib/api/types';

const mocks = vi.hoisted(() => ({
    moduleKeys: [] as string[],
    requirements: null as PlanRequirementsDto | null,
```

In the same file, lines 31-32, replace

```tsx
                moduleKeys: mocks.moduleKeys,
                initialOptions: [{ id: 'opt-1', months: 12, kind: 'INITIAL', isActive: true }],
```

with

```tsx
                moduleKeys: mocks.moduleKeys,
                requirements: mocks.requirements,
                initialOptions: [{ id: 'opt-1', months: 12, kind: 'INITIAL', isActive: true }],
```

In the same file, lines 111-113, replace

```tsx
beforeEach(() => {
    mocks.moduleKeys = [];
    mocks.presetsArg = undefined;
```

with

```tsx
beforeEach(() => {
    mocks.moduleKeys = [];
    mocks.requirements = null;
    mocks.presetsArg = undefined;
```

In the same file, line 208, replace

```tsx
describe('useProvisionEventForm vendor settings', () => {
```

with

```tsx
describe('useProvisionEventForm asking for a date and a place', () => {
    function openOn(moduleKeys: string[]) {
        mocks.requirements = planRequirementsOf(moduleKeys);
        const { result } = renderHook(() => useProvisionEventForm(HOST));
        act(() => {
            result.current.setPlanTierCode('GRANT');
            result.current.setTitle('Baptism');
            result.current.setTimezone('Europe/Athens');
        });
        return result;
    }

    it('needs neither for a plan of photos, and sends neither when they are empty', async () => {
        const result = openOn(['gallery']);
        expect(result.current.isStartRequired).toBe(false);
        expect(result.current.isVenueRequired).toBe(false);
        expect(result.current.canReview).toBe(true);

        act(() => result.current.setLocationName('   '));
        await submitTwice(result);
        const { event } = mocks.calls[0] as AdminProvisionEventRequestDto;
        expect(event).toMatchObject({ title: 'Baptism', timezone: 'Europe/Athens' });
        for (const key of ['startAt', 'endAt', 'locationName', 'locationAddress'] as const) expect(event[key]).toBeUndefined();
    });

    it('sends what was typed all the same', async () => {
        const result = openOn(['gallery']);
        act(() => fillRequired(result.current));
        await submitTwice(result);
        expect((mocks.calls[0] as AdminProvisionEventRequestDto).event).toMatchObject({
            startAt: new Date('2999-06-01T12:00').toISOString(),
            locationName: 'Church',
            locationAddress: 'Main St 1',
        });
    });

    it('needs the date once an end is typed', () => {
        const result = openOn(['gallery']);
        act(() => result.current.setEndAt('2999-06-01T23:00'));
        expect(result.current.isStartRequired).toBe(true);
        expect(result.current.canReview).toBe(false);
        act(() => result.current.setStartAt('2999-06-01T12:00'));
        expect(result.current.canReview).toBe(true);
    });

    it('needs the date and no place for the invitation, and both with posts', () => {
        const invitation = openOn(['save_my_date']);
        expect(invitation.current.canReview).toBe(false);
        act(() => invitation.current.setStartAt('2999-06-01T12:00'));
        expect(invitation.current.canReview).toBe(true);

        const posts = openOn(['posts']);
        act(() => posts.current.setStartAt('2999-06-01T12:00'));
        expect(posts.current.canReview).toBe(false);
        act(() => fillRequired(posts.current));
        expect(posts.current.canReview).toBe(true);
    });
});

describe('useProvisionEventForm vendor settings', () => {
```

- [ ] **Step 2: Run them, see them fail**

Run: `npx vitest run lib/landingCategories.test.ts hooks/useProvisionEventForm.test.tsx components/admin/ProvisionEventForm.test.tsx components/admin/plans/EventTypePlansTable.test.tsx`
Expected: "Unlimited" and "80" in the Members column of the plans without Posts, "80 members" still there, required date and place fields, the
copies without posts shown twice, and `isStartRequired` undefined.

- [ ] **Step 3: Write the code**

In `components/admin/plans/PlanRow.tsx`, lines 50-51, replace

```tsx
    const status = visibilityOf(plan);
    const price = formatPlanMoney(plan, locale);
```

with

```tsx
    const status = visibilityOf(plan);
    // An event plan without Posts takes no guests, so its member limit says nothing.
    const takesGuests = plan.scope !== 'EVENT' || plan.moduleKeys.includes('posts');
    const price = formatPlanMoney(plan, locale);
```

In the same file, line 74, replace

```tsx
            <td className="px-2.5 py-2 font-mono text-ink-muted">{formatLimitValue(plan.maxMembers, 'count') ?? t('unlimited')}</td>
```

with

```tsx
            <td className="px-2.5 py-2 font-mono text-ink-muted">
                {takesGuests ? (
                    (formatLimitValue(plan.maxMembers, 'count') ?? t('unlimited'))
                ) : (
                    <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">{t('plans.grid.notIncluded')}</span>
                    </>
                )}
            </td>
```

In `lib/landingCategories.ts`, line 112, replace

```ts
        guests: plan.maxMembers,
```

with

```ts
        // Only a plan with posts takes guests; without them the number says nothing.
        guests: plan.moduleKeys.includes('posts') ? plan.maxMembers : null,
```

In `hooks/useProvisionEventForm.ts`, line 22, replace

```ts
import { getCurrentTimezone, getSupportedTimezones } from '@/lib/timezones';
```

with

```ts
import { planAsksDate, planAsksVenue } from '@/lib/planTiers';
import { getCurrentTimezone, getSupportedTimezones } from '@/lib/timezones';
```

In the same file, lines 89-90, replace

```ts
    const isTimezoneValid = timezoneOptions.includes(timezone);
    const { startAtMin, startAtMax, endAtMin } = getScheduleDatetimeLocalBounds({ startAt, endAt });
```

with

```ts
    const isTimezoneValid = timezoneOptions.includes(timezone);
    // The server takes no end without a start.
    const isStartRequired = planAsksDate(selectedPlan) || Boolean(endAt);
    const isVenueRequired = planAsksVenue(selectedPlan);
    const { startAtMin, startAtMax, endAtMin } = getScheduleDatetimeLocalBounds({ startAt, endAt });
```

In the same file, line 101, replace

```ts
        startAt &&
        isTimezoneValid &&
```

with

```ts
        (startAt || !isStartRequired) &&
        isTimezoneValid &&
```

In the same file, lines 107-108, replace

```ts
        locationName.trim() &&
        locationAddress.trim() &&
```

with

```ts
        (!isVenueRequired || (locationName.trim() && locationAddress.trim())) &&
```

In the same file, lines 146-148, replace

```ts
        const startAtIso = datetimeLocalValueToIso(startAt);
        if (!startAtIso) return;
        const endAtIso = endAt ? (datetimeLocalValueToIso(endAt) ?? undefined) : undefined;
```

with

```ts
        const startAtIso = startAt ? (datetimeLocalValueToIso(startAt) ?? undefined) : undefined;
        if (isStartRequired && !startAtIso) return;
        const endAtIso = endAt ? (datetimeLocalValueToIso(endAt) ?? undefined) : undefined;
```

In the same file, lines 171-172, replace

```ts
                    locationName: locationName.trim(),
                    locationAddress: locationAddress.trim(),
```

with

```ts
                    locationName: locationName.trim() || undefined,
                    locationAddress: locationAddress.trim() || undefined,
```

In the same file, lines 229-230, replace

```ts
        startAt,
        setStartAt,
        endAt,
```

with

```ts
        startAt,
        setStartAt,
        isStartRequired,
        endAt,
```

In the same file, lines 242-243, replace

```ts
        locationName,
        setLocationName,
```

with

```ts
        isVenueRequired,
        locationName,
        setLocationName,
```

In `components/admin/ProvisionEventForm.tsx`, line 137, replace

```tsx
                        <span>{t('memberLimit', { value: formatLimitValue(selectedPlan.maxMembers, 'count') ?? tAdmin('unlimited') })}</span>
```

with

```tsx
                        {/* Only a plan with Posts takes guests */}
                        {selectedPlan.moduleKeys.includes('posts') ? (
                            <span>{t('memberLimit', { value: formatLimitValue(selectedPlan.maxMembers, 'count') ?? tAdmin('unlimited') })}</span>
                        ) : null}
```

In the same file, lines 180-182, replace

```tsx
                <AdminField label={fieldLabels.startAt} required>
                    <input
                        required
```

with

```tsx
                <AdminField label={fieldLabels.startAt} required={form.isStartRequired} optional={!form.isStartRequired}>
                    <input
                        required={form.isStartRequired}
```

In the same file, lines 240-245, replace

```tsx
                    <AdminField label={fieldLabels.locationName} required>
                        <input required value={form.locationName} onChange={handleLocationNameChange} className={adminInputClass()} />
                    </AdminField>
                    <AdminField label={t('locationAddress')} required>
                        <input required value={form.locationAddress} onChange={handleLocationAddressChange} className={adminInputClass()} />
                    </AdminField>
```

with

```tsx
                    <AdminField label={fieldLabels.locationName} required={form.isVenueRequired} optional={!form.isVenueRequired}>
                        <input
                            required={form.isVenueRequired}
                            value={form.locationName}
                            onChange={handleLocationNameChange}
                            className={adminInputClass()}
                        />
                    </AdminField>
                    <AdminField label={t('locationAddress')} required={form.isVenueRequired} optional={!form.isVenueRequired}>
                        <input
                            required={form.isVenueRequired}
                            value={form.locationAddress}
                            onChange={handleLocationAddressChange}
                            className={adminInputClass()}
                        />
                    </AdminField>
```

In `components/admin/ProvisionEventReview.tsx`, line 39, replace

```tsx
        [fieldLabels.startAt, formatDate(locale, form.startAt, { dateStyle: 'medium', timeStyle: 'short' })],
```

with

```tsx
        ...(form.startAt
            ? [[fieldLabels.startAt, formatDate(locale, form.startAt, { dateStyle: 'medium', timeStyle: 'short' })] as [string, string]]
            : []),
```

- [ ] **Step 4: Run them, see them pass**

Run: `npx vitest run lib/landingCategories.test.ts hooks/useProvisionEventForm.test.tsx components/admin/ProvisionEventForm.test.tsx components/admin/plans && npx tsc --noEmit`
Expected: every test passes, no type errors.

- [ ] **Step 5: Commit**

```bash
git add components/admin/plans/PlanRow.tsx components/admin/plans/EventTypePlansTable.test.tsx lib/landingCategories.ts lib/landingCategories.test.ts hooks/useProvisionEventForm.ts hooks/useProvisionEventForm.test.tsx components/admin/ProvisionEventForm.tsx components/admin/ProvisionEventForm.test.tsx components/admin/ProvisionEventReview.tsx
git commit -m "Ask for a date, a place and members in the admin only where a plan has them" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task E13: The whole check

Comes last. Needs all of the above. Nothing to write unless something fails.

- [ ] **Step 1: Run every check**

```bash
npx tsc --noEmit
npx eslint .
npx vitest run
```

Expected: no type errors, no lint errors, every test passes. `eslint` still prints the two warnings `staging` has today
(`components/manage/ThemePicker.test.tsx`, `components/plan/UsagePanel.tsx`). `lib/colorInputs.test.ts` and
`components/ui/MediaFileInput.test.tsx` read the whole source tree and can pass the 5 second limit on a busy machine, and
`app/(main)/save-my-date/editor/[draftId]/PageClient.hostFlow.test.tsx` can miss a dialog there: run a red one of these again alone before
looking for a mistake.

- [ ] **Step 2: Look for leftovers**

```bash
git grep -n "createAll\|setPlanChangeCount\|name=\"maxMembers\"" -- '*.ts' '*.tsx'
git grep -n "blankUnlimited" -- '*.ts' '*.tsx'
```

Expected: nothing. The two message files still have `fields.blankUnlimited` when E10's step 6 was left out.

- [ ] **Step 3: Look at the stories**

Run `npm run storybook` and open `Admin/Plans/Refusal`, `Admin/Plans/Notices`, `Admin/Plans/Limits` and `Admin/Plans/IncludedSwitch`, in
English and in Greek, at 1280 px and at 375 px. Check that no line is cut and that the picked half of "Up to / Unlimited" stands out. The
visual check on the pull request will show them as new.

---

### Left as today

- The duplicate form says nothing about the copy being hidden. The list shows it as Hidden.
- `plans.duplicate.subtitle` says that the price is copied. That stays true of the normal prices; promo prices are not copied.
- Two shared copies without Posts that differ only in a stored `gallery.qrUploadEnabled` are still reported as different on the landing
  categories screen. No plan on sale is like that.
- "Provision event" always sends a timezone, also without a date. The server takes it, and the field is filled in already.
