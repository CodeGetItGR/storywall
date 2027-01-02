import type { CheckoutResponseDto, OrderSummaryDto } from '@/lib/api/types';
import { readConsent } from '@/lib/consent';
import { isTryDesignPath } from '@/lib/tryDesignAddress';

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

// Whether the pixel may run now: an id for this deployment, consent to advertising, and not on /try, whose address
// names a visitor's invitation. Loads it on the first call that may. Every track call goes through here, so they are safe
// to call anywhere.
export function startTikTokPixel(): boolean {
    const pixelId = tiktokPixelId();
    if (!pixelId || readConsent()?.ads !== true || isTryDesignPath(window.location.pathname)) return false;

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

// The identify in flight or done on each ttq, so a re-render never sends it twice and a second
// caller waits for the first one's send instead of returning before it.
const identified = new WeakMap<Ttq, { userId: string; promise: Promise<void> }>();

async function sendIdentify(ttq: Ttq, user: TikTokUser): Promise<void> {
    try {
        const email = user.email?.trim().toLowerCase();
        const [hashedEmail, hashedId] = await Promise.all([email ? sha256Hex(email) : Promise.resolve(null), sha256Hex(user.userId)]);
        ttq.identify({ ...(hashedEmail ? { email: hashedEmail } : {}), ...(hashedId ? { external_id: hashedId } : {}) });
    } catch {
        // Hashing failed: the visitor goes unmatched. Never an error for the caller.
    }
}

// TikTok matches the hashed email and user id to its own accounts. Hashed here, before sending.
// Never rejects.
export function identifyTikTokUser(user: TikTokUser | null): Promise<void> {
    const ttq = window.ttq;
    if (!ttq || !user) return Promise.resolve();
    const current = identified.get(ttq);
    if (current?.userId === user.userId) return current.promise;

    const promise = sendIdentify(ttq, user);
    identified.set(ttq, { userId: user.userId, promise });
    return promise;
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
// True when the event was queued, so the caller knows to give it a moment to leave.
export function trackTikTokInitiateCheckout(checkout: CheckoutResponseDto): boolean {
    if (!startTikTokPixel()) return false;
    const order: TikTokOrder = {
        id: checkout.orderId,
        kind: checkout.breakdown.kind,
        amountMinor: checkout.breakdown.totalMinor,
        currency: checkout.breakdown.currency,
    };
    window.ttq?.track('InitiateCheckout', orderProperties(order), { event_id: checkout.orderId });
    return true;
}

export async function trackTikTokCompleteRegistration(user: TikTokUser): Promise<void> {
    if (!startTikTokPixel()) return;
    await identifyTikTokUser(user);
    window.ttq?.track('CompleteRegistration', {});
}
