// Server-only: a direct authenticated GET against Spring, used to prefetch
// React Query cache entries in Server Components before handing them to
// <HydrationBoundary>. Deliberately minimal — no 401 retry/refresh, since a
// stale token here just means the prefetch is skipped and the existing
// client-side hook fetches normally after hydration (see the try/catch
// around every call site).

import type { Locale } from '@/i18n/config';
import { getServerLocale } from '@/i18n/serverLocale';
import { endpoints } from '@/lib/api/endpoints';
import type { EventDetailResponseDto, ModuleKeyConvention } from '@/lib/api/types';
import { readableModuleKeys } from '@/lib/eventLifecycle';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';

export const PUBLIC_CONFIG_CACHE_TAG = 'public-config';
export const PUBLIC_CONFIG_REVALIDATE_SECONDS = 300;

export async function serverGet<T>(path: string, accessToken: string): Promise<T> {
    const locale = await getServerLocale();
    const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: { Authorization: `Bearer ${accessToken}`, 'Accept-Language': locale },
        cache: 'no-store',
    });

    if (!res.ok) {
        throw new Error(`Server prefetch failed for ${path} with status ${res.status}`);
    }

    return res.json() as Promise<T>;
}

// Like serverGet, but a 404 or 204 resolves to null: for resources that may simply not
// exist yet (e.g. the business profile), where "none" is a valid cache value.
export async function serverGetOrNull<T>(path: string, accessToken: string): Promise<T | null> {
    const locale = await getServerLocale();
    const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: { Authorization: `Bearer ${accessToken}`, 'Accept-Language': locale },
        cache: 'no-store',
    });

    if (res.status === 404 || res.status === 204) return null;
    if (!res.ok) {
        throw new Error(`Server prefetch failed for ${path} with status ${res.status}`);
    }

    return res.json() as Promise<T>;
}

// Whether the event has the module, mirroring useModuleReadable, so a prefetch
// skips a read the backend would answer with 409 / 5012. The event detail
// fetch is deduped with events/[eventId]/layout.tsx's own within one render.
export async function serverModuleReadable(eventId: string, moduleKey: ModuleKeyConvention, accessToken: string): Promise<boolean> {
    const event = await serverGet<EventDetailResponseDto>(endpoints.events.byId(eventId), accessToken);
    return readableModuleKeys(event).has(moduleKey);
}

// Server-only: like serverGet, but for endpoints that don't require auth (e.g.
// GET /api/config). No Authorization header is sent.
export async function serverPublicGet<T>(path: string): Promise<T> {
    const locale = await getServerLocale();
    const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: { 'Accept-Language': locale },
        cache: 'no-store',
    });

    if (!res.ok) {
        throw new Error(`Server prefetch failed for ${path} with status ${res.status}`);
    }

    return res.json() as Promise<T>;
}

// Server-only: like serverPublicGet, but a 404 resolves to null, for public resources a link may
// name that don't exist.
export async function serverPublicGetOrNull<T>(path: string): Promise<T | null> {
    const locale = await getServerLocale();
    const res = await fetch(`${API_BASE_URL}${path}`, {
        headers: { 'Accept-Language': locale },
        cache: 'no-store',
    });

    if (res.status === 404) return null;
    if (!res.ok) {
        throw new Error(`Server fetch failed for ${path} with status ${res.status}`);
    }

    return res.json() as Promise<T>;
}

// How long a saved response with signed picture links may be reused. The backend signs them for an hour and hands
// them out with at least forty minutes left, so a page always gets links with twenty-five or more.
export const SIGNED_LINK_WINDOW_SECONDS = 900;

type PublicCacheOptions = {
    // The response holds signed picture links, which expire. `revalidate` alone gives the first visitor after a quiet
    // spell the last saved copy, however old.
    signedLinks?: boolean;
};

// The backend is down, restarting or refusing for now. Any other status is its answer.
function isBackendFailure(res: Response): boolean {
    return res.status >= 500 || res.status === 429;
}

// For responses that are the same for everyone, saved by Next. With signed links the window is part of the key Next
// saves a response under, so a copy is not read after its own window. The one exception is a failing backend: the
// window before is tried then, whose links still have ten minutes or more.
async function publicCachedFetch(
    path: string,
    locale: string,
    next: NextFetchRequestConfig,
    { signedLinks = false }: PublicCacheOptions,
): Promise<Response> {
    const read = (headers: Record<string, string>) => fetch(`${API_BASE_URL}${path}`, { headers: { 'Accept-Language': locale, ...headers }, next });
    if (!signedLinks) return read({});

    const cacheWindow = Math.floor(Date.now() / (SIGNED_LINK_WINDOW_SECONDS * 1000));
    const readWindow = (index: number) => read({ 'X-Cache-Window': String(index) });
    const [current] = await Promise.allSettled([readWindow(cacheWindow)]);
    if (current.status === 'fulfilled' && !isBackendFailure(current.value)) return current.value;

    const previous = await readWindow(cacheWindow - 1).catch(() => null);
    if (previous?.ok) return previous;
    if (current.status === 'rejected') throw current.reason;
    return current.value;
}

// Server-only: like serverPublicGet, but cached for `revalidateSeconds`. Every
// server-side call reaches Spring from this server's address, so an uncached
// public lookup that runs on every page view shares one rate-limit budget
// across all visitors. Only for responses that are the same for everyone.
export async function serverPublicCachedGet<T>(path: string, revalidateSeconds: number, options: PublicCacheOptions = {}): Promise<T> {
    const locale = await getServerLocale();
    const res = await publicCachedFetch(path, locale, { revalidate: revalidateSeconds }, options);

    if (!res.ok) {
        throw new Error(`Server fetch failed for ${path} with status ${res.status}`);
    }

    return res.json() as Promise<T>;
}

// Like serverPublicCachedGet, but a 404 resolves to null, for public pages a link may name that don't exist.
export async function serverPublicCachedGetOrNull<T>(path: string, revalidateSeconds: number, options: PublicCacheOptions = {}): Promise<T | null> {
    const locale = await getServerLocale();
    const res = await publicCachedFetch(path, locale, { revalidate: revalidateSeconds }, options);

    if (res.status === 404) return null;
    if (!res.ok) {
        throw new Error(`Server fetch failed for ${path} with status ${res.status}`);
    }

    return res.json() as Promise<T>;
}

// The public configuration controls landing-page feature gates and pricing.
// It is safe to share between visitors, but is deliberately separate from the
// generic public helper so future public endpoints do not become cached by
// accident. The event types' pictures in it are signed links.
export async function serverPublicConfigGet<T>(path: string, locale?: Locale): Promise<T> {
    const requestLocale = locale ?? (await getServerLocale());
    const res = await publicCachedFetch(
        path,
        requestLocale,
        { revalidate: PUBLIC_CONFIG_REVALIDATE_SECONDS, tags: [PUBLIC_CONFIG_CACHE_TAG] },
        { signedLinks: true },
    );

    if (!res.ok) {
        throw new Error(`Server prefetch failed for ${path} with status ${res.status}`);
    }

    return res.json() as Promise<T>;
}
