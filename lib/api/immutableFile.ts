import { type NextRequest, NextResponse } from 'next/server';

import { clientIpFrom, clientIpHeaders } from '@/lib/auth/springAuth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? '';
const FETCH_TIMEOUT_MS = 10_000;

export function uncached(status: 404 | 502) {
    return new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

// A backend file served from our own origin, for what a browser won't take from R2 (fonts, masks). The bytes behind its
// URL never change: a 200 is cached for a year, at the CDN too (Vercel only caches function responses with s-maxage).
// Everything else is no-store, so an outage or a not-yet-uploaded file isn't pinned in caches.
// The browser's address goes along (as springAuth.ts does), or every viewer would share one
// rate-limit bucket on the backend; redirect: 'error' keeps that secret from following a redirect.
// HEAD goes upstream as HEAD, so no body is read.
export async function serveImmutableFile(request: NextRequest, path: string, typeOf: (upstream: Response) => string | null) {
    let body: ArrayBuffer | null;
    let type: string | null;
    try {
        const upstream = await fetch(`${API_BASE_URL}${path}`, {
            method: request.method,
            headers: clientIpHeaders(clientIpFrom(request.headers)),
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        if (upstream.status !== 200) return uncached(upstream.status === 404 ? 404 : 502);
        type = typeOf(upstream);
        if (!type) return uncached(502);
        body = request.method === 'HEAD' ? null : await upstream.arrayBuffer();
    } catch {
        return uncached(502);
    }

    return new NextResponse(body, {
        status: 200,
        headers: {
            'Content-Type': type,
            'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
        },
    });
}
