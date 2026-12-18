# KAN-331 TikTok pixel (storywall) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Load the TikTok pixel only with ads consent, and send page views, Purchase, InitiateCheckout and CompleteRegistration. Checkouts carry TikTok's cookie and click id, so guestwall-be can send its own Purchase.

**Architecture:** `lib/tiktokPixel.ts` owns the `ttq` queue, loading and every track call. Each call first checks the pixel id and ads consent, so it is safe to call from anywhere. `hooks/useTikTokPixel.ts` follows consent changes, identifies the visitor, sends page views and reports a paid order. `<TikTokPixel />` renders it next to `<MetaPixel />`. `useTikTokCheckoutPixel()` loads it early on checkout screens. `lib/tiktokClickId.ts` keeps the `ttclid` and builds the checkout body part. `navigateToCheckout` fires InitiateCheckout, and `AuthProvider` fires CompleteRegistration.

**Tech Stack:** Next.js App Router, React 19, TypeScript, next-intl messages, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-14-kan-331-tiktok-pixel-design.md`, Part 1. **Backend first:** guestwall-be plan `2026-12-14-kan-331-tiktok-backend.md`. The frontend works against a backend without it, because Spring ignores unknown body fields and `newAccount` is optional, but nothing is stored server-side until that is deployed.

**Branch:** `claude/kan-331-tiktok-pixel` in the worktree `C:\Users\User\WebstormProjects\storywall-kan-331` (spec and plans already committed). Every commit message starts with `KAN-331:` and ends with the `Co-Authored-By` line.

**Two changes from the spec, both narrower:**
1. `ttq.load()` injects TikTok's script itself, as in TikTok's own snippet, so there is no `next/script` tag.
2. The sign-up screen doesn't mount a component. `trackTikTokCompleteRegistration` starts the pixel on demand, and the event goes out when the script arrives. Sign-up is a client-side navigation, so the page stays alive. Checkout screens do preload, because the browser leaves for the payment page right after InitiateCheckout.

**Copy:** only the two `CookieConsent.adsBody` strings change, with the wording the owner approved on 2026-12-12 (quoted in Task 1). Change nothing else.

---

## File structure

| File | Responsibility |
|---|---|
| Modify `lib/consent.ts` | `CONSENT_VERSION` 5; `_ttp`, `sw_ttclid` are ad cookies |
| Modify `messages/en.json`, `messages/el.json` | `CookieConsent.adsBody` |
| Create `lib/tiktokPixel.ts` | id, `ttq` queue, start/grant/revoke, identify, page, the three track calls |
| Create `lib/tiktokClickId.ts` | `ttclid` arrival, `sw_ttclid` cookie, `checkoutAdTracking()` |
| Create `hooks/useTikTokClickTracking.ts`, `components/layout/TikTokClickTracker.tsx` | save the click id once consent allows |
| Modify `providers/AppProviders.tsx`, `providers/PublicProviders.tsx` | mount `TikTokClickTracker` |
| Create `hooks/useTikTokPixel.ts` | consent, identify, page views, purchase; plus `useTikTokCheckoutPixel()` |
| Create `components/consent/TikTokPixel.tsx` | renders the hook |
| Modify `components/consent/CookieConsent.tsx`, `components/checkout/CheckoutConversionTags.tsx` | mount it |
| Modify `hooks/useBilling.ts`, `hooks/useCreateEventFormController.ts`, `hooks/useInvitationEventCheckout.ts` | `adTracking` in bodies, preload |
| Modify `lib/billing.ts` | InitiateCheckout in `navigateToCheckout` |
| Modify `lib/api/types.ts`, `lib/auth/authRouteHelpers.ts`, `providers/AuthProvider.tsx` | `newAccount`, CompleteRegistration |
| Modify `lib/security/securityHeaders.mjs`, `.env.example` | CSP for `analytics.tiktok.com`; env var |

---

### Task 1: Consent version, ad cookies, banner copy

**Files:**
- Modify: `lib/consent.ts`
- Modify: `messages/en.json` (key `CookieConsent.adsBody`)
- Modify: `messages/el.json` (key `CookieConsent.adsBody`)
- Test: `lib/consent.test.ts`

- [ ] **Step 1: Write the failing test**

Add to `lib/consent.test.ts`:

```ts
describe('TikTok ad cookies', () => {
    it('are cleared with the other ad cookies', () => {
        document.cookie = '_ttp=abc; Path=/';
        document.cookie = 'sw_ttclid=E.C.P.abc; Path=/';

        clearAdCookies();

        expect(document.cookie).not.toContain('_ttp=');
        expect(document.cookie).not.toContain('sw_ttclid=');
    });

    it('asks everyone again once TikTok joins the ads choice', () => {
        expect(CONSENT_VERSION).toBe(5);
    });
});
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run lib/consent.test.ts`
Expected: FAIL on both.

- [ ] **Step 3: Change `lib/consent.ts`**

```ts
export const CONSENT_VERSION = 5;
```

```ts
// Google Ads' click and conversion cookies, the Meta Pixel's (_fbp, _fbc), and TikTok's (_ttp, plus our own sw_ttclid).
const AD_COOKIE_PREFIXES = ['_gcl_', '_fbp', '_fbc', '_ttp', 'sw_ttclid'];
```

- [ ] **Step 4: Change the banner copy (approved 2026-12-12)**

`messages/en.json`, `CookieConsent.adsBody`:
- old: `Lets Google Ads and Meta measure which ads bring people to StoryWall.`
- new: `Lets Google Ads, Meta and TikTok measure which ads bring people to StoryWall.`

`messages/el.json`, `CookieConsent.adsBody`:
- old: `Επιτρέπει στο Google Ads και στη Meta να μετρούν ποιες διαφημίσεις φέρνουν επισκέπτες στο StoryWall.`
- new: `Επιτρέπει στο Google Ads, στη Meta και στο TikTok να μετρούν ποιες διαφημίσεις φέρνουν επισκέπτες στο StoryWall.`

Then: `grep -rn "Google Ads and Meta\|Google Ads και στη Meta" --include=*.ts --include=*.tsx --include=*.json . | grep -v node_modules`. If a test or story asserts the old line, update it to the new line. Any other copy that names the ad partners stays as it is: list it in the PR and ask the owner.

- [ ] **Step 5: Run the tests**

Run: `npx vitest run lib/consent.test.ts components/consent`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/consent.ts lib/consent.test.ts messages/en.json messages/el.json
git commit -m "KAN-331: ads consent names TikTok and asks again

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: The pixel library

**Files:**
- Create: `lib/tiktokPixel.ts`
- Test: `lib/tiktokPixel.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { createHash } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CheckoutResponseDto } from '@/lib/api/types';
import { writeConsent } from '@/lib/consent';
import {
    identifyTikTokUser,
    revokeTikTokPixelConsent,
    sha256Hex,
    startTikTokPixel,
    TIKTOK_PIXEL_SCRIPT_URL,
    trackTikTokCompleteRegistration,
    trackTikTokInitiateCheckout,
    trackTikTokPurchase,
} from '@/lib/tiktokPixel';

const sha = (value: string) => createHash('sha256').update(value).digest('hex');

// The commands queued for TikTok's script, which never loads in tests.
function queued(): unknown[][] {
    return Array.from((window.ttq ?? []) as unknown[]).filter(Array.isArray) as unknown[][];
}

function commands(name: string) {
    return queued().filter(([command]) => command === name);
}

beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST');
});

afterEach(() => {
    vi.unstubAllEnvs();
    delete window.ttq;
    delete window.TiktokAnalyticsObject;
    document.head.querySelectorAll('script[src^="https://analytics.tiktok.com"]').forEach((script) => script.remove());
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
});

describe('startTikTokPixel', () => {
    it('loads nothing without consent to advertising', () => {
        writeConsent({ ads: false, analytics: true });
        expect(startTikTokPixel()).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('loads nothing without a pixel id', () => {
        vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', '');
        writeConsent({ ads: true, analytics: false });
        expect(startTikTokPixel()).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('grants consent and loads the pixel once', () => {
        writeConsent({ ads: true, analytics: false });

        expect(startTikTokPixel()).toBe(true);
        expect(startTikTokPixel()).toBe(true);

        expect(commands('grantConsent')).toHaveLength(1);
        expect(window.ttq?._i['TT-TEST']).toBeDefined();
        const scripts = document.head.querySelectorAll(`script[src="${TIKTOK_PIXEL_SCRIPT_URL}?sdkid=TT-TEST&lib=ttq"]`);
        expect(scripts).toHaveLength(1);
        // No automatic page view: those are sent by hand.
        expect(commands('page')).toHaveLength(0);
    });

    it('revokes once the visitor changes their mind', () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();
        revokeTikTokPixelConsent();
        expect(commands('revokeConsent')).toHaveLength(1);
    });
});

describe('identify', () => {
    it('hashes the trimmed, lowercased email and the user id', async () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();

        await identifyTikTokUser({ userId: 'user-1', email: ' Host@Example.com ' });

        expect(commands('identify')).toEqual([['identify', { email: sha('host@example.com'), external_id: sha('user-1') }]]);
    });

    it('identifies the same user once', async () => {
        writeConsent({ ads: true, analytics: false });
        startTikTokPixel();

        await identifyTikTokUser({ userId: 'user-1', email: null });
        await identifyTikTokUser({ userId: 'user-1', email: null });

        expect(commands('identify')).toEqual([['identify', { external_id: sha('user-1') }]]);
    });

    it('sha256Hex matches Node', async () => {
        expect(await sha256Hex('abc')).toBe(sha('abc'));
    });
});

describe('events', () => {
    beforeEach(() => writeConsent({ ads: true, analytics: false }));

    it('reports a purchase with its order id as the event id', () => {
        trackTikTokPurchase({ id: 'order-1', kind: 'ACTIVATION', amountMinor: 4900, currency: 'EUR' });

        expect(commands('track')).toEqual([
            [
                'track',
                'Purchase',
                { value: 49, currency: 'EUR', contents: [{ content_id: 'ACTIVATION', content_type: 'product', content_name: 'ACTIVATION' }] },
                { event_id: 'order-1' },
            ],
        ]);
    });

    it('reports a purchase another host paid without a value', () => {
        trackTikTokPurchase({ id: 'order-2', kind: 'UPGRADE', amountMinor: null, currency: null });

        expect(commands('track')[0][2]).toEqual({ contents: [{ content_id: 'UPGRADE', content_type: 'product', content_name: 'UPGRADE' }] });
    });

    it('reports a checkout start from the checkout response', () => {
        trackTikTokInitiateCheckout({
            orderId: 'order-3',
            redirectUrl: 'https://checkout.stripe.com/x',
            breakdown: { kind: 'EXTENSION', totalMinor: 1500, currency: 'EUR' },
        } as CheckoutResponseDto);

        expect(commands('track')).toEqual([
            [
                'track',
                'InitiateCheckout',
                { value: 15, currency: 'EUR', contents: [{ content_id: 'EXTENSION', content_type: 'product', content_name: 'EXTENSION' }] },
                { event_id: 'order-3' },
            ],
        ]);
    });

    it('reports a sign-up after identifying the new account', async () => {
        await trackTikTokCompleteRegistration({ userId: 'user-9', email: 'new@example.com' });

        const names = queued().map(([command]) => command);
        expect(names.indexOf('identify')).toBeLessThan(names.indexOf('track'));
        expect(commands('track')).toEqual([['track', 'CompleteRegistration', {}, { event_id: 'user-9' }]]);
    });

    it('sends nothing without consent', async () => {
        writeConsent({ ads: false, analytics: false });

        trackTikTokPurchase({ id: 'order-1', kind: 'ACTIVATION', amountMinor: 4900, currency: 'EUR' });
        await trackTikTokCompleteRegistration({ userId: 'user-9', email: null });

        expect(window.ttq).toBeUndefined();
    });
});
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run lib/tiktokPixel.test.ts`
Expected: FAIL, module `@/lib/tiktokPixel` not found.

- [ ] **Step 3: Write `lib/tiktokPixel.ts`**

```ts
import type { CheckoutResponseDto, OrderSummaryDto } from '@/lib/api/types';
import { readConsent } from '@/lib/consent';

// The TikTok pixel (KAN-331). Set only on the production deployment, so local and preview builds
// never send data to the TikTok ad account. Read on each call so tests can set it.
export function tiktokPixelId(): string | null {
    return process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || null;
}

export const TIKTOK_PIXEL_SCRIPT_URL = 'https://analytics.tiktok.com/i18n/pixel/events.js';

const TTQ_METHODS = [
    'page',
    'track',
    'identify',
    'instances',
    'debug',
    'on',
    'off',
    'once',
    'ready',
    'alias',
    'group',
    'enableCookie',
    'disableCookie',
    'holdConsent',
    'revokeConsent',
    'grantConsent',
] as const;

type TtqMethod = (typeof TTQ_METHODS)[number];
type TtqCommand = (...args: unknown[]) => void;
type TtqQueue = unknown[] & Partial<Record<TtqMethod, TtqCommand>> & { _u?: string };

export type Ttq = unknown[] &
    Record<TtqMethod, TtqCommand> & {
        methods: TtqMethod[];
        setAndDefer: (target: TtqQueue, method: TtqMethod) => void;
        instance: (id: string) => TtqQueue;
        load: (id: string, options?: Record<string, unknown>) => void;
        _i: Record<string, TtqQueue>;
        _t: Record<string, number>;
        _o: Record<string, Record<string, unknown>>;
    };

declare global {
    interface Window {
        ttq?: Ttq;
        TiktokAnalyticsObject?: string;
    }
}

export type TikTokUser = { userId: string; email: string | null };
export type TikTokOrder = Pick<OrderSummaryDto, 'id' | 'kind' | 'amountMinor' | 'currency'>;

// The queue TikTok's script reads once it loads: TikTok's own snippet, typed, with its automatic
// page view left out. load() adds the script tag itself, as the snippet does.
function ensureTikTokPixel(): Ttq {
    if (window.ttq) return window.ttq;

    const ttq = [] as unknown as Ttq;
    ttq.methods = [...TTQ_METHODS];
    ttq.setAndDefer = (target, method) => {
        target[method] = (...args: unknown[]) => {
            target.push([method, ...args]);
        };
    };
    for (const method of ttq.methods) ttq.setAndDefer(ttq as unknown as TtqQueue, method);
    ttq.instance = (id) => {
        const instance = (ttq._i[id] ?? []) as TtqQueue;
        for (const method of ttq.methods) ttq.setAndDefer(instance, method);
        return instance;
    };
    ttq._i = {};
    ttq._t = {};
    ttq._o = {};
    ttq.load = (id, options) => {
        const queue = [] as unknown as TtqQueue;
        queue._u = TIKTOK_PIXEL_SCRIPT_URL;
        ttq._i[id] = queue;
        ttq._t[id] = Date.now();
        ttq._o[id] = options ?? {};
        const script = document.createElement('script');
        script.async = true;
        script.src = `${TIKTOK_PIXEL_SCRIPT_URL}?sdkid=${id}&lib=ttq`;
        document.head.appendChild(script);
    };

    window.TiktokAnalyticsObject = 'ttq';
    window.ttq = ttq;
    return ttq;
}

// Whether the pixel may run now: an id for this deployment and consent to advertising. Loads it on
// the first call that may. Every track call goes through here, so they are safe to call anywhere.
export function startTikTokPixel(): boolean {
    const pixelId = tiktokPixelId();
    if (!pixelId || readConsent()?.ads !== true) return false;

    const ttq = ensureTikTokPixel();
    if (!ttq._i[pixelId]) {
        ttq.grantConsent();
        ttq.load(pixelId);
    }
    return true;
}

// For a visitor who turns advertising back on after turning it off on this page. No-op before load.
export function grantTikTokPixelConsent(): void {
    window.ttq?.grantConsent();
}

export function revokeTikTokPixelConsent(): void {
    window.ttq?.revokeConsent();
}

export async function sha256Hex(value: string): Promise<string | null> {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return null;
    const digest = await subtle.digest('SHA-256', new TextEncoder().encode(value));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// The user identified on each ttq, so a re-render never sends it twice.
const identified = new WeakMap<Ttq, string>();

// TikTok matches the hashed email and user id to its own accounts. Hashed here, before sending.
export async function identifyTikTokUser(user: TikTokUser | null): Promise<void> {
    const ttq = window.ttq;
    if (!ttq || !user || identified.get(ttq) === user.userId) return;
    identified.set(ttq, user.userId);

    const email = user.email?.trim().toLowerCase();
    const [hashedEmail, hashedId] = await Promise.all([email ? sha256Hex(email) : Promise.resolve(null), sha256Hex(user.userId)]);
    ttq.identify({ ...(hashedEmail ? { email: hashedEmail } : {}), ...(hashedId ? { external_id: hashedId } : {}) });
}

export function trackTikTokPageview(): void {
    window.ttq?.page();
}

function orderProperties(order: TikTokOrder) {
    const contents = [{ content_id: order.kind, content_type: 'product', content_name: order.kind }];
    return order.amountMinor !== null ? { value: order.amountMinor / 100, currency: order.currency ?? 'EUR', contents } : { contents };
}

// The order id is the event id: guestwall-be sends the same purchase with it, and TikTok counts it once.
export function trackTikTokPurchase(order: TikTokOrder): void {
    if (!startTikTokPixel()) return;
    window.ttq?.track('Purchase', orderProperties(order), { event_id: order.id });
}

// Just before the browser leaves for the payment page.
export function trackTikTokInitiateCheckout(checkout: CheckoutResponseDto): void {
    if (!startTikTokPixel()) return;
    const order: TikTokOrder = {
        id: checkout.orderId,
        kind: checkout.breakdown.kind,
        amountMinor: checkout.breakdown.totalMinor,
        currency: checkout.breakdown.currency,
    };
    window.ttq?.track('InitiateCheckout', orderProperties(order), { event_id: checkout.orderId });
}

export async function trackTikTokCompleteRegistration(user: TikTokUser): Promise<void> {
    if (!startTikTokPixel()) return;
    await identifyTikTokUser(user);
    window.ttq?.track('CompleteRegistration', {}, { event_id: user.userId });
}
```

- [ ] **Step 4: Run the test to make sure it passes**

Run: `npx vitest run lib/tiktokPixel.test.ts`
Expected: PASS. If `crypto.subtle` is missing in the test environment, `sha256Hex` returns null and the identify tests fail. In that case add `import { webcrypto } from 'node:crypto';` and `vi.stubGlobal('crypto', webcrypto);` in the test's `beforeEach`. Don't change the library.

- [ ] **Step 5: Commit**

```bash
git add lib/tiktokPixel.ts lib/tiktokPixel.test.ts
git commit -m "KAN-331: TikTok pixel library

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: The click id

**Files:**
- Create: `lib/tiktokClickId.ts`
- Create: `hooks/useTikTokClickTracking.ts`
- Create: `components/layout/TikTokClickTracker.tsx`
- Modify: `providers/AppProviders.tsx` (next to `<CampaignAttributionTracker />`, line ~82)
- Modify: `providers/PublicProviders.tsx` (next to `<CampaignAttributionTracker />`, line ~21)
- Test: `lib/tiktokClickId.test.ts`, `hooks/useTikTokClickTracking.test.ts`

- [ ] **Step 1: Write the failing tests**

`lib/tiktokClickId.test.ts`:

```ts
import { afterEach, describe, expect, it } from 'vitest';

import { writeConsent } from '@/lib/consent';
import {
    checkoutAdTracking,
    currentTikTokClickArrival,
    readTikTokClickIdCookie,
    rememberTikTokClickArrival,
    TIKTOK_CLICK_ID_COOKIE,
    writeTikTokClickIdCookie,
} from '@/lib/tiktokClickId';

afterEach(() => {
    document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=; Max-Age=0; Path=/`;
    document.cookie = '_ttp=; Max-Age=0; Path=/';
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
});

describe('TikTok click id', () => {
    it('remembers the ttclid from the address', () => {
        rememberTikTokClickArrival('https://www.storywall.gr/?ttclid=E.C.P.abc&utm_source=tiktok');
        expect(currentTikTokClickArrival()).toBe('E.C.P.abc');
    });

    it('ignores an address without one, keeping the last click', () => {
        rememberTikTokClickArrival('https://www.storywall.gr/?ttclid=E.C.P.first');
        rememberTikTokClickArrival('https://www.storywall.gr/pricing');
        expect(currentTikTokClickArrival()).toBe('E.C.P.first');
    });

    it('ignores a value no click id could be', () => {
        rememberTikTokClickArrival('https://www.storywall.gr/?ttclid=E.C.P.ok');
        rememberTikTokClickArrival(`https://www.storywall.gr/?ttclid=${'x'.repeat(300)}`);
        expect(currentTikTokClickArrival()).toBe('E.C.P.ok');
    });

    it('round-trips through its cookie', () => {
        writeTikTokClickIdCookie('E.C.P.abc');
        expect(readTikTokClickIdCookie()).toBe('E.C.P.abc');
    });
});

describe('checkoutAdTracking', () => {
    it('is empty without consent to advertising', () => {
        writeConsent({ ads: false, analytics: true });
        document.cookie = '_ttp=ttp-1; Path=/';
        expect(checkoutAdTracking()).toEqual({});
    });

    it('is empty with consent but nothing to send', () => {
        writeConsent({ ads: true, analytics: false });
        expect(checkoutAdTracking()).toEqual({});
    });

    it('sends the cookie and the click id with consent', () => {
        writeConsent({ ads: true, analytics: false });
        document.cookie = '_ttp=ttp-1; Path=/';
        writeTikTokClickIdCookie('E.C.P.abc');
        expect(checkoutAdTracking()).toEqual({ adTracking: { ttp: 'ttp-1', ttclid: 'E.C.P.abc' } });
    });

    it('sends the cookie alone when there was no ad click', () => {
        writeConsent({ ads: true, analytics: false });
        document.cookie = '_ttp=ttp-1; Path=/';
        expect(checkoutAdTracking()).toEqual({ adTracking: { ttp: 'ttp-1', ttclid: null } });
    });
});
```

`hooks/useTikTokClickTracking.test.ts`:

```ts
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useTikTokClickTracking } from '@/hooks/useTikTokClickTracking';
import { writeConsent } from '@/lib/consent';
import { readTikTokClickIdCookie, TIKTOK_CLICK_ID_COOKIE } from '@/lib/tiktokClickId';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(() => {
    cleanup();
    document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=; Max-Age=0; Path=/`;
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
    window.history.replaceState(null, '', '/');
});

describe('useTikTokClickTracking', () => {
    it('saves the click id only with consent to advertising', () => {
        window.history.replaceState(null, '', '/?ttclid=E.C.P.hook');

        writeConsent({ ads: false, analytics: true });
        renderHook(() => useTikTokClickTracking());
        expect(readTikTokClickIdCookie()).toBeNull();
        cleanup();

        writeConsent({ ads: true, analytics: false });
        renderHook(() => useTikTokClickTracking());
        expect(readTikTokClickIdCookie()).toBe('E.C.P.hook');
    });
});
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run lib/tiktokClickId.test.ts hooks/useTikTokClickTracking.test.ts`
Expected: FAIL, modules not found.

- [ ] **Step 3: Write `lib/tiktokClickId.ts`**

```ts
import type { AdTrackingDto } from '@/lib/api/types';
import { readConsent } from '@/lib/consent';

// The click id TikTok adds to an ad's link (KAN-331), kept so guestwall-be can tell TikTok which ad
// a purchase came from. Written only with ads consent, and sent only while that consent holds.
// Cleared with the other ad cookies when consent is withdrawn (lib/consent.ts).

export const TIKTOK_CLICK_ID_COOKIE = 'sw_ttclid';
// TikTok's own browser cookie, set by its script once it loads.
const TIKTOK_BROWSER_COOKIE = '_ttp';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
// Matches the server's cap (OrderAdMatchRecorder): anything longer is not a real value.
const MAX_LENGTH = 255;

// This visit's click id, until consent allows the cookie. Module memory: gone on the next full page load.
let arrival: string | null = null;

function cleanValue(value: string | null | undefined): string | null {
    const trimmed = value?.trim();
    if (!trimmed || trimmed.length > MAX_LENGTH || /[\u0000-\u001f\u007f]/.test(trimmed)) return null;
    return trimmed;
}

export function rememberTikTokClickArrival(href: string): void {
    try {
        const clickId = cleanValue(new URL(href).searchParams.get('ttclid'));
        if (clickId) arrival = clickId;
    } catch {
        // Not a URL: nothing to remember.
    }
}

export function currentTikTokClickArrival(): string | null {
    return arrival;
}

function readCookie(name: string): string | null {
    const prefix = `${name}=`;
    const match = document.cookie.split('; ').find((part) => part.startsWith(prefix));
    if (!match) return null;
    try {
        return cleanValue(decodeURIComponent(match.slice(prefix.length)));
    } catch {
        return null;
    }
}

export function writeTikTokClickIdCookie(clickId: string): void {
    try {
        const secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=${encodeURIComponent(clickId)}; Max-Age=${MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
    } catch {
        // Blocked cookies: nothing is kept.
    }
}

export function readTikTokClickIdCookie(): string | null {
    return readCookie(TIKTOK_CLICK_ID_COOKIE);
}

// Spread into a checkout body next to checkoutAttribution(). Present only with ads consent: the
// server reads its presence as that consent.
export function checkoutAdTracking(): { adTracking?: AdTrackingDto } {
    if (readConsent()?.ads !== true) return {};
    const ttp = readCookie(TIKTOK_BROWSER_COOKIE);
    const ttclid = readTikTokClickIdCookie();
    return ttp || ttclid ? { adTracking: { ttp, ttclid } } : {};
}
```

- [ ] **Step 4: Add the type**

In `lib/api/types.ts`, next to `CheckoutAttributionDto`:

```ts
// TikTok's _ttp cookie and the ad link's ttclid, sent with a checkout only with ads consent (KAN-331).
export interface AdTrackingDto {
    ttp: string | null;
    ttclid: string | null;
}
```

Add `adTracking?: AdTrackingDto;` to every checkout request type that has `attribution?: CheckoutAttributionDto;` (around lines 1970 and 2299), and to `StorageCheckoutRequestDto`, `ExtensionCheckoutRequestDto` and `AddonCheckoutRequestDto`.

- [ ] **Step 5: Write the hook and the tracker**

`hooks/useTikTokClickTracking.ts`:

```ts
'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { useCookieConsent } from '@/hooks/useCookieConsent';
import { currentTikTokClickArrival, readTikTokClickIdCookie, rememberTikTokClickArrival, writeTikTokClickIdCookie } from '@/lib/tiktokClickId';

// Notes a TikTok ad's click id in the address, and saves it once ads consent allows.
export function useTikTokClickTracking() {
    const pathname = usePathname();
    const { consent } = useCookieConsent();
    const ads = consent?.ads === true;

    useEffect(() => {
        rememberTikTokClickArrival(window.location.href);
    }, [pathname]);

    useEffect(() => {
        if (!ads) return;
        const arrival = currentTikTokClickArrival();
        if (arrival && arrival !== readTikTokClickIdCookie()) writeTikTokClickIdCookie(arrival);
    }, [ads, pathname]);
}
```

`components/layout/TikTokClickTracker.tsx`:

```tsx
'use client';

import { useTikTokClickTracking } from '@/hooks/useTikTokClickTracking';

export function TikTokClickTracker() {
    useTikTokClickTracking();
    return null;
}
```

Mount `<TikTokClickTracker />` right after `<CampaignAttributionTracker />` in both `providers/AppProviders.tsx` and `providers/PublicProviders.tsx`, with the matching import.

- [ ] **Step 6: Run the tests**

Run: `npx vitest run lib/tiktokClickId.test.ts hooks/useTikTokClickTracking.test.ts providers/AppProviders.test.tsx`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/tiktokClickId.ts lib/tiktokClickId.test.ts lib/api/types.ts hooks/useTikTokClickTracking.ts hooks/useTikTokClickTracking.test.ts components/layout/TikTokClickTracker.tsx providers/AppProviders.tsx providers/PublicProviders.tsx
git commit -m "KAN-331: keep the TikTok click id with ads consent

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: The pixel hook and component

**Files:**
- Create: `hooks/useTikTokPixel.ts`
- Create: `components/consent/TikTokPixel.tsx`
- Modify: `components/consent/CookieConsent.tsx`
- Modify: `components/checkout/CheckoutConversionTags.tsx`
- Test: `hooks/useTikTokPixel.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCookieConsent } from '@/hooks/useCookieConsent';
import { type TikTokPixelOptions, useTikTokPixel } from '@/hooks/useTikTokPixel';
import { writeConsent } from '@/lib/consent';
import type { TikTokOrder } from '@/lib/tiktokPixel';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const ORDER: TikTokOrder = { id: 'order-1', kind: 'ACTIVATION', amountMinor: 4900, currency: 'EUR' };
const ADS_ONLY = { ads: true, analytics: false };
const ANALYTICS_ONLY = { ads: false, analytics: true };

function commands(name: string, event?: string) {
    const queued = Array.from((window.ttq ?? []) as unknown[]).filter(Array.isArray) as unknown[][];
    return queued.filter(([command, action]) => command === name && (event === undefined || action === event));
}

function renderPixel(initialProps: TikTokPixelOptions) {
    return renderHook((props: TikTokPixelOptions) => useTikTokPixel(props), { initialProps });
}

beforeEach(() => vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST'));

afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    delete window.ttq;
    delete window.TiktokAnalyticsObject;
    pathname = '/';
    document.cookie = 'sw_consent=; Max-Age=0; Path=/';
});

describe('useTikTokPixel', () => {
    it('loads nothing without consent to advertising', () => {
        writeConsent(ANALYTICS_ONLY);
        const { result } = renderPixel({ user: null });
        expect(result.current).toBe(false);
        expect(window.ttq).toBeUndefined();
    });

    it('sends one page view per path', async () => {
        writeConsent(ADS_ONLY);
        const { result, rerender } = renderPixel({ user: null });
        await waitFor(() => expect(result.current).toBe(true));
        expect(commands('page')).toHaveLength(1);

        rerender({ user: null });
        expect(commands('page')).toHaveLength(1);

        pathname = '/pricing';
        rerender({ user: null });
        expect(commands('page')).toHaveLength(2);
    });

    it('sends no page views on checkout screens', async () => {
        writeConsent(ADS_ONLY);
        const { result } = renderPixel({ user: null, pageViews: false });
        await waitFor(() => expect(result.current).toBe(true));
        expect(commands('page')).toHaveLength(0);
    });

    it('waits for the signed-in user before anything is sent', async () => {
        writeConsent(ADS_ONLY);
        const { result, rerender } = renderPixel({ user: undefined, purchase: ORDER });
        expect(result.current).toBe(false);
        expect(commands('track')).toHaveLength(0);

        rerender({ user: { userId: 'user-1', email: 'host@example.com' }, purchase: ORDER });
        await waitFor(() => expect(commands('track', 'Purchase')).toHaveLength(1));
        const names = (Array.from(window.ttq as unknown[]) as unknown[][]).map(([command]) => command);
        expect(names.indexOf('identify')).toBeLessThan(names.indexOf('track'));
    });

    it('reports a purchase once', async () => {
        writeConsent(ADS_ONLY);
        const { rerender } = renderPixel({ user: null, purchase: ORDER });
        await waitFor(() => expect(commands('track', 'Purchase')).toHaveLength(1));
        rerender({ user: null, purchase: { ...ORDER } });
        expect(commands('track', 'Purchase')).toHaveLength(1);
    });

    it('revokes and grants again as the visitor changes their mind', async () => {
        writeConsent(ADS_ONLY);
        const { result } = renderHook(() => ({ ready: useTikTokPixel({ user: null }), consent: useCookieConsent() }));
        await waitFor(() => expect(result.current.ready).toBe(true));

        act(() => result.current.consent.save(ANALYTICS_ONLY));
        expect(result.current.ready).toBe(false);
        expect(commands('revokeConsent')).toHaveLength(1);

        act(() => result.current.consent.save(ADS_ONLY));
        expect(commands('grantConsent')).toHaveLength(2);
    });
});
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run hooks/useTikTokPixel.test.ts`
Expected: FAIL, module not found.

- [ ] **Step 3: Write `hooks/useTikTokPixel.ts`**

```ts
'use client';

import { usePathname } from 'next/navigation';
import { useContext, useEffect, useRef, useState } from 'react';

import { useCookieConsent } from '@/hooks/useCookieConsent';
import {
    grantTikTokPixelConsent,
    identifyTikTokUser,
    revokeTikTokPixelConsent,
    startTikTokPixel,
    type TikTokOrder,
    type TikTokUser,
    tiktokPixelId,
    trackTikTokPageview,
    trackTikTokPurchase,
} from '@/lib/tiktokPixel';
import { AuthContext } from '@/providers/AuthProvider';

export type TikTokPixelOptions = {
    // The signed-in visitor, for TikTok to match. undefined while it is still loading, so the pixel
    // waits rather than sending events without it. null when signed out.
    user: TikTokUser | null | undefined;
    // The paid order to report as a purchase, once known.
    purchase?: TikTokOrder | null;
    // Off on checkout screens, which load the pixel only to send InitiateCheckout.
    pageViews?: boolean;
};

// Whether the pixel is running and has identified the visitor. It needs an id for this deployment
// and consent to advertising; once loaded, the script stays until the next full page load.
export function useTikTokPixel({ user, purchase = null, pageViews = true }: TikTokPixelOptions): boolean {
    const { consent } = useCookieConsent();
    const enabled = Boolean(tiktokPixelId()) && consent?.ads === true;
    const userKey = user === undefined ? undefined : (user?.userId ?? 'signed-out');
    const [identifiedKey, setIdentifiedKey] = useState<string | null>(null);
    const ready = enabled && userKey !== undefined && identifiedKey === userKey;
    const revoked = useRef(false);
    const reportedOrderId = useRef<string | null>(null);
    const pathname = usePathname();

    // Start on the first grant; pass every later change of mind on.
    useEffect(() => {
        if (!consent) return;
        if (enabled) {
            if (revoked.current) grantTikTokPixelConsent();
            revoked.current = false;
            startTikTokPixel();
        } else if (window.ttq && !revoked.current) {
            revokeTikTokPixelConsent();
            revoked.current = true;
        }
    }, [consent, enabled]);

    useEffect(() => {
        if (!enabled || userKey === undefined) return;
        let cancelled = false;
        void identifyTikTokUser(user ?? null).then(() => {
            if (!cancelled) setIdentifiedKey(userKey);
        });
        return () => {
            cancelled = true;
        };
    }, [enabled, user, userKey]);

    // One page view per path.
    useEffect(() => {
        if (ready && pageViews) trackTikTokPageview();
    }, [ready, pageViews, pathname]);

    useEffect(() => {
        if (!ready || !purchase || reportedOrderId.current === purchase.id) return;
        reportedOrderId.current = purchase.id;
        trackTikTokPurchase(purchase);
    }, [purchase, ready]);

    return ready;
}

// Checkout screens: loads the pixel and identifies the host ahead of InitiateCheckout, which fires
// just before the browser leaves for the payment page. Reads the session without requiring an
// AuthProvider, so the billing hooks keep working in tests that render them bare.
export function useTikTokCheckoutPixel(): void {
    const auth = useContext(AuthContext);
    const user = !auth || auth.isBootstrapping ? undefined : auth.user ? { userId: auth.user.userId, email: auth.user.email } : null;
    useTikTokPixel({ user, pageViews: false });
}
```

`user` is a new object on every render in `useTikTokCheckoutPixel`. The identify effect still runs only once per user, because it depends on `userKey`, and `identifyTikTokUser` skips a user it already identified. If eslint's exhaustive-deps flags `user`, keep it in the list. The function guards against repeats.

- [ ] **Step 4: Write the component and mount it**

`components/consent/TikTokPixel.tsx`:

```tsx
'use client';

import { type TikTokPixelOptions, useTikTokPixel } from '@/hooks/useTikTokPixel';

// The TikTok pixel. Mounted next to the Meta Pixel: on the public pages (where ad clicks arrive)
// and the checkout success page (where purchases are recorded). Its script is added by the pixel
// itself, so this renders nothing.
export function TikTokPixel(options: TikTokPixelOptions) {
    useTikTokPixel(options);
    return null;
}
```

In `components/consent/CookieConsent.tsx`, add `<TikTokPixel user={null} />` after `<MetaPixel email={null} />`, with its import. Extend the comment to say TikTok gets no user on these pages either.

In `components/checkout/CheckoutConversionTags.tsx`, add after `<MetaPixel ... />`:

```tsx
            <TikTokPixel purchase={purchase} user={isBootstrapping ? undefined : user ? { userId: user.userId, email: user.email } : null} />
```

with its import. Change the comment's second line to: `// Meta and TikTok also get the signed-in host to match the purchase to an ad.`

- [ ] **Step 5: Run the tests**

Run: `npx vitest run hooks/useTikTokPixel.test.ts components/consent components/checkout`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add hooks/useTikTokPixel.ts hooks/useTikTokPixel.test.ts components/consent/TikTokPixel.tsx components/consent/CookieConsent.tsx components/checkout/CheckoutConversionTags.tsx
git commit -m "KAN-331: TikTok page views and purchases

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Checkouts

**Files:**
- Modify: `hooks/useBilling.ts` (`useCheckout`, `useUpgradeCheckout`, `useStorageCheckout`, `useExtensionCheckout`, `useAddonCheckout`)
- Modify: `hooks/useCreateEventFormController.ts` (checkout post, line ~549)
- Modify: `hooks/useInvitationEventCheckout.ts` (checkout post, line ~193)
- Modify: `lib/billing.ts` (`navigateToCheckout`)
- Test: `hooks/useBilling.adTracking.test.tsx`, `lib/billing.test.ts`

- [ ] **Step 1: Write the failing tests**

`hooks/useBilling.adTracking.test.tsx`:

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAddonCheckout, useCheckout, useExtensionCheckout, useStorageCheckout, useUpgradeCheckout } from '@/hooks/useBilling';
import { CONSENT_COOKIE, writeConsent } from '@/lib/consent';
import { TIKTOK_CLICK_ID_COOKIE, writeTikTokClickIdCookie } from '@/lib/tiktokClickId';

const mocks = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get: vi.fn(), post: (...args: unknown[]) => mocks.post(...args) },
}));
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

function wrapper({ children }: { children: React.ReactNode }) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

function sentBody() {
    expect(mocks.post).toHaveBeenCalledTimes(1);
    return mocks.post.mock.calls[0][1] as Record<string, unknown>;
}

const consentFields = { requestsImmediateStart: true, acknowledgesWithdrawalTerms: true, termsVersion: 'v1' };
const adTracking = { ttp: 'ttp-1', ttclid: 'E.C.P.abc' };

describe('TikTok ad tracking in checkout requests', () => {
    beforeEach(() => {
        mocks.post.mockReset();
        mocks.post.mockResolvedValue({});
        writeConsent({ ads: true, analytics: false });
        document.cookie = '_ttp=ttp-1; Path=/';
        writeTikTokClickIdCookie('E.C.P.abc');
    });
    afterEach(() => {
        cleanup();
        document.cookie = '_ttp=; Max-Age=0; Path=/';
        document.cookie = `${TIKTOK_CLICK_ID_COOKIE}=; Max-Age=0; Path=/`;
        document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
    });

    it.each([
        ['activation', () => useCheckout('event-1'), consentFields],
        ['upgrade', () => useUpgradeCheckout('event-1'), { ...consentFields, planTierCode: 'PLUS' }],
        ['storage', () => useStorageCheckout('event-1'), { ...consentFields, paidServiceCode: 'STORAGE_50' }],
        ['extension', () => useExtensionCheckout('event-1'), { ...consentFields, coverageOptionId: 'option-1' }],
        ['add-on', () => useAddonCheckout('event-1'), { ...consentFields, paidServiceCodes: ['WISHBOOK'] }],
    ] as const)('sends it with %s', async (_kind, useHook, input) => {
        const { result } = renderHook(useHook, { wrapper });

        await act(() => (result.current.mutateAsync as (body: unknown) => Promise<unknown>)(input));

        expect(sentBody()).toMatchObject({ adTracking });
    });

    it('sends nothing without consent to advertising', async () => {
        writeConsent({ ads: false, analytics: true });
        const { result } = renderHook(() => useCheckout('event-1'), { wrapper });

        await act(() => result.current.mutateAsync(consentFields));

        expect(sentBody()).not.toHaveProperty('adTracking');
    });
});
```

Add to `lib/billing.test.ts`:

```ts
describe('navigateToCheckout', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        delete window.ttq;
        document.cookie = 'sw_consent=; Max-Age=0; Path=/';
    });

    it('reports the checkout start to TikTok before leaving', () => {
        vi.stubEnv('NEXT_PUBLIC_TIKTOK_PIXEL_ID', 'TT-TEST');
        writeConsent({ ads: true, analytics: false });
        const assign = vi.fn();
        vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, origin: 'https://www.storywall.gr', assign });

        navigateToCheckout('event-1', {
            orderId: 'order-3',
            redirectUrl: 'https://checkout.stripe.com/x',
            breakdown: { kind: 'EXTENSION', totalMinor: 1500, currency: 'EUR' },
        } as CheckoutResponseDto);

        const tracked = (Array.from(window.ttq as unknown[]) as unknown[][]).filter(([command]) => command === 'track');
        expect(tracked[0]?.[1]).toBe('InitiateCheckout');
        expect(assign).toHaveBeenCalledWith('https://checkout.stripe.com/x');
    });
});
```

Add the imports the block needs to the top of `lib/billing.test.ts`: `afterEach`, `vi` from vitest, `CheckoutResponseDto` from types, `navigateToCheckout` from `@/lib/billing`, `writeConsent` from `@/lib/consent`. If `vi.spyOn(window, 'location', 'get')` isn't allowed in this jsdom, use `vi.stubGlobal('location', { origin: 'https://www.storywall.gr', assign })` instead.

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run hooks/useBilling.adTracking.test.tsx lib/billing.test.ts`
Expected: FAIL. No `adTracking` in the bodies and no `track` command.

- [ ] **Step 3: Send `adTracking` and preload in `hooks/useBilling.ts`**

Add the imports:

```ts
import { useTikTokCheckoutPixel } from '@/hooks/useTikTokPixel';
import { checkoutAdTracking } from '@/lib/tiktokClickId';
```

In each of the five hooks, call `useTikTokCheckoutPixel();` as the first line and spread `...checkoutAdTracking()` into the body. For example:

```ts
export function useCheckout(eventId: string) {
    useTikTokCheckoutPixel();
    const queryClient = useQueryClient();
    return useMutation({
        // A body is required as of 2026-09 — requestsImmediateStart/acknowledgesWithdrawalTerms
        // are mandatory consent, not optional metadata (billing-fe-guide §6).
        mutationFn: (input: CheckoutRequestDto) =>
            api.post<CheckoutResponseDto>(endpoints.events.checkout(eventId), { ...input, ...checkoutAttribution(), ...checkoutAdTracking() }),
```

The other four change like this:
- `useUpgradeCheckout`: `{ ...input, ...checkoutAttribution(), ...checkoutAdTracking() }`
- `useStorageCheckout`: `{ ...input, ...checkoutAdTracking() }`
- `useExtensionCheckout`: `{ ...input, ...checkoutAdTracking() }`
- `useAddonCheckout`: `{ ...input, ...checkoutAdTracking() }`

- [ ] **Step 4: The two direct checkout posts**

In `hooks/useCreateEventFormController.ts` and `hooks/useInvitationEventCheckout.ts`, add `...checkoutAdTracking(),` on the line after `...checkoutAttribution(),` in the `endpoints.events.checkout(eventId)` body. Call `useTikTokCheckoutPixel();` once at the top of the exported hook (`useCreateEventFormController` / `useInvitationEventCheckout`). Add the two imports from Step 3.

- [ ] **Step 5: InitiateCheckout in `lib/billing.ts`**

```ts
import { trackTikTokInitiateCheckout } from '@/lib/tiktokPixel';
```

```ts
export function navigateToCheckout(eventId: string, checkout: CheckoutResponseDto, planTierCode?: string | null, returnTo?: string | null): void {
    rememberPendingCheckout(eventId, checkout.orderId, planTierCode, returnTo);
    // A no-op without ads consent.
    trackTikTokInitiateCheckout(checkout);
    const destination = checkout.redirectUrl.includes('/checkout/success')
        ? checkoutSuccessUrl(window.location.origin, eventId, checkout.orderId, planTierCode)
        : checkout.redirectUrl;
    window.location.assign(destination);
}
```

- [ ] **Step 6: Run the tests**

Run: `npx vitest run hooks/useBilling lib/billing.test.ts hooks/useCreateEventFormController hooks/useInvitationEventCheckout hooks/useDraftActivationCheckout hooks/useFeatureAddons hooks/useInvitationAddonStep`
Expected: PASS, the existing attribution tests included. Those tests mock `navigateToCheckout`, so no `ttq` is touched. If one fails because `useTikTokCheckoutPixel` calls `usePathname` without a `next/navigation` mock, add `vi.mock('next/navigation', ...)` to that test file the same way its sibling tests do.

- [ ] **Step 7: Commit**

```bash
git add hooks/useBilling.ts hooks/useBilling.adTracking.test.tsx hooks/useCreateEventFormController.ts hooks/useInvitationEventCheckout.ts lib/billing.ts lib/billing.test.ts
git commit -m "KAN-331: checkouts send TikTok ad tracking and InitiateCheckout

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: CompleteRegistration

**Files:**
- Modify: `lib/api/types.ts` (`AuthResponseDto` line ~763, `AuthSessionDto` line ~783)
- Modify: `lib/auth/authRouteHelpers.ts` (`toSessionDto`)
- Modify: `providers/AuthProvider.tsx` (`register`, `oauth`)
- Test: `lib/auth/authRouteHelpers.test.ts`, `providers/AuthProvider.test.tsx`

- [ ] **Step 1: Write the failing tests**

Add to `lib/auth/authRouteHelpers.test.ts`. Extend its import to `import { rejectCrossSiteRequest, rejectNonJsonBody, toSessionDto } from './authRouteHelpers';` and add `import type { AuthResponseDto } from '@/lib/api/types';`. Then:

```ts
describe('toSessionDto', () => {
    const auth: AuthResponseDto = {
        accessToken: 'token-1',
        refreshToken: 'refresh-1',
        userId: 'user-1',
        email: 'host@example.test',
        role: 'USER',
        firstName: 'Host',
        lastName: null,
        profilePictureUrl: null,
        authProvider: 'LOCAL',
        isGuestAccount: false,
        status: 'ACTIVE',
        createdAt: '2026-09-01T00:00:00Z',
        guestKey: null,
    };

    it('passes on whether the request created the account', () => {
        expect(toSessionDto({ ...auth, newAccount: true }).newAccount).toBe(true);
        expect(toSessionDto({ ...auth, newAccount: false }).newAccount).toBe(false);
        expect(toSessionDto(auth).newAccount).toBe(false);
    });

    it('never passes on the refresh token', () => {
        expect(toSessionDto(auth)).not.toHaveProperty('refreshToken');
    });
});
```

Add to `providers/AuthProvider.test.tsx`, with `vi.mock('@/lib/tiktokPixel', ...)` near the other mocks and `trackTikTokCompleteRegistration: vi.fn()` added to `mocks`:

```ts
vi.mock('@/lib/tiktokPixel', () => ({ trackTikTokCompleteRegistration: (...args: unknown[]) => mocks.trackTikTokCompleteRegistration(...args) }));
```

```ts
describe('TikTok sign-ups', () => {
    beforeEach(() => mocks.trackTikTokCompleteRegistration.mockReset().mockResolvedValue(undefined));

    it('reports every registration', async () => {
        const { result } = renderAuthHook();
        await waitFor(() => expect(result.current.isBootstrapping).toBe(false));

        await act(() => result.current.register({ email: 'host@example.test', password: 'password123' } as never));

        expect(mocks.trackTikTokCompleteRegistration).toHaveBeenCalledWith({ userId: 'user-1', email: 'host@example.test' });
    });

    it('reports a Google or Apple sign-in only when it created the account', async () => {
        const { result } = renderAuthHook();
        await waitFor(() => expect(result.current.isBootstrapping).toBe(false));

        mocks.authClient.oauth.mockResolvedValueOnce({ ...session, newAccount: false });
        await act(() => result.current.oauth('GOOGLE', { idToken: 'id-token-1' }));
        expect(mocks.trackTikTokCompleteRegistration).not.toHaveBeenCalled();

        mocks.authClient.oauth.mockResolvedValueOnce({ ...session, newAccount: true });
        await act(() => result.current.oauth('GOOGLE', { idToken: 'id-token-2' }));
        expect(mocks.trackTikTokCompleteRegistration).toHaveBeenCalledTimes(1);
    });
});
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run lib/auth/authRouteHelpers.test.ts providers/AuthProvider.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Types and mapping**

In `lib/api/types.ts` add to `AuthResponseDto` after `createdAt`:

```ts
    // True only when this request created the account (KAN-331). Missing from older backends.
    newAccount?: boolean;
```

and to `AuthSessionDto` after `createdAt`:

```ts
    // True only on the response to the request that created the account.
    newAccount?: boolean;
```

In `toSessionDto`, add `newAccount: auth.newAccount ?? false,` after `createdAt`.

- [ ] **Step 4: Report the sign-up in `providers/AuthProvider.tsx`**

```ts
import { trackTikTokCompleteRegistration } from '@/lib/tiktokPixel';
```

In `register`, after `setSession(session);`:

```ts
            // A no-op without ads consent.
            void trackTikTokCompleteRegistration({ userId: session.userId, email: session.email });
```

In `oauth`, after `setSession(session);`:

```ts
            if (session.newAccount) void trackTikTokCompleteRegistration({ userId: session.userId, email: session.email });
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run lib/auth providers/AuthProvider.test.tsx providers/AuthProvider.sessionUnavailable.test.tsx`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/api/types.ts lib/auth/authRouteHelpers.ts lib/auth/authRouteHelpers.test.ts providers/AuthProvider.tsx providers/AuthProvider.test.tsx
git commit -m "KAN-331: report sign-ups to TikTok

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Security headers and env

**Files:**
- Modify: `lib/security/securityHeaders.mjs`
- Modify: `.env.example`
- Test: `lib/security/securityHeaders.test.ts`

- [ ] **Step 1: Write the failing test**

Add next to the Meta Pixel test (line ~165), copying its structure:

```ts
    it('allows TikTok Pixel origins only when the pixel id is set', () => {
        expect(contentSecurityPolicy(PRODUCTION)).not.toContain('tiktok');

        const csp = directives({ ...PRODUCTION, NEXT_PUBLIC_TIKTOK_PIXEL_ID: 'TT' });
        expect(csp.get('script-src')).toContain('https://analytics.tiktok.com');
        expect(csp.get('img-src')).toContain('https://analytics.tiktok.com');
        expect(csp.get('connect-src')).toContain('https://analytics.tiktok.com');
        expect(csp.get('frame-src')).not.toContain('https://analytics.tiktok.com');
    });
```

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run lib/security/securityHeaders.test.ts`
Expected: FAIL.

- [ ] **Step 3: Add the origins**

In `lib/security/securityHeaders.mjs`, next to the Meta constants:

```js
// The TikTok pixel's script and the endpoint it sends events to (KAN-331).
const TIKTOK_PIXEL = ['https://analytics.tiktok.com'];
```

In `pageDirectives`, add `const tiktokPixel = Boolean(env.NEXT_PUBLIC_TIKTOK_PIXEL_ID);` after `metaPixel`. Add `...(tiktokPixel ? TIKTOK_PIXEL : []),` after the Meta line in `script-src`, `img-src` and `connect-src`.

Append to `.env.example`, after `NEXT_PUBLIC_META_PIXEL_ID=`:

```
# TikTok pixel (KAN-331). Production only; blank everywhere else.
NEXT_PUBLIC_TIKTOK_PIXEL_ID=
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run lib/security/securityHeaders.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/security/securityHeaders.mjs lib/security/securityHeaders.test.ts .env.example
git commit -m "KAN-331: allow the TikTok pixel in the CSP when it is set

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Checks, browser check, PR

- [ ] **Step 1: Worktree dependencies**

If `node_modules` is missing in the worktree, set it up with the project's `starting-work-in-a-worktree` skill (`setup-worktree.mjs`) before any of the commands below.

- [ ] **Step 2: Static checks and tests**

```bash
npx tsc --noEmit
npx eslint .
npx vitest run
```

Expected: all clean. Fix every lint error before going on.

- [ ] **Step 3: Browser check**

Run the local check with a placeholder pixel id. Use only `preview_start {url: "http://localhost:3000/"}` against a dev server the owner runs, never `preview_start {name}` (see memory "Dev server shares .next"). Set `NEXT_PUBLIC_TIKTOK_PIXEL_ID=DCCLUNRC77U4IHGH0P1G` in `.env.local` for this check only, and remove it afterwards. Then on the landing page:
1. Before accepting cookies: no request to `analytics.tiktok.com` (network panel), and `window.ttq` is undefined.
2. Open the banner. The ads line reads "Lets Google Ads, Meta and TikTok measure…" in English and the new line in Greek.
3. Accept ads: one `events.js?sdkid=…` script loads, one page event goes out, and the console shows **no CSP violation**. If TikTok calls another host (for example an `analytics-*.tiktok.com` or `tiktokw` host), add that exact origin to `TIKTOK_PIXEL` and rerun Task 7's test.
4. Open `/?ttclid=E.C.P.test`: the `sw_ttclid` cookie appears.
5. Turn ads off in cookie settings: `_ttp` and `sw_ttclid` are gone.
Check at mobile and desktop widths. Signed-in parts (checkout start, success page, sign-up) are covered by unit tests. Use the `checking-signed-in-ui-locally` skill only if the owner asks for a signed-in check.

- [ ] **Step 4: Visual check note**

The banner's ads line changes, so stories that show the cookie banner or settings sheet will show a text diff in `visual-regression`. That is expected. Send the owner the report link and wait. Never tick the approve box.

- [ ] **Step 5: Push and open the PR into `staging`**

```bash
git fetch origin staging
git merge origin/staging
npx tsc --noEmit && npx eslint . && npx vitest run
git push -u origin claude/kan-331-tiktok-pixel
```

PR title: `KAN-331: TikTok pixel and Events API`. The body covers:
- What the pixel sends, and that it is consent-gated.
- The approved copy change, old and new.
- `CONSENT_VERSION` 5 re-asks everyone.
- The new env var (Vercel production only, set by the owner).
- A link to the guestwall-be PR, with deploy order backend first.
- An SEO check against `docs/seo-guidelines.md`: no route changes, so no blockers. Say so.
- The two narrowings from the spec listed at the top of this plan.
- End with the Claude Code line. Name no other Jira key.

---

## Self-review notes

- Spec Part 1 coverage: pixel and CSP (Tasks 2, 7), consent and copy (Task 1, Task 4 grant/revoke), click id (Task 3), matching (Task 2 identify, Task 4), the four events (Task 4 page view + Purchase, Task 5 InitiateCheckout, Task 6 CompleteRegistration), checkout body (Task 5), `newAccount` (Task 6).
- Names used across tasks: `tiktokPixelId()`, `startTikTokPixel()`, `identifyTikTokUser(TikTokUser | null)`, `trackTikTokPurchase(TikTokOrder)`, `trackTikTokInitiateCheckout(CheckoutResponseDto)`, `trackTikTokCompleteRegistration(TikTokUser)`, `checkoutAdTracking()`, `TIKTOK_CLICK_ID_COOKIE`, `useTikTokPixel(TikTokPixelOptions)`, `useTikTokCheckoutPixel()`.
