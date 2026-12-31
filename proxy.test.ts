// @vitest-environment node
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { localeCookieName } from '@/i18n/config';
import { PUBLIC_LOCALE_HEADER } from '@/i18n/publicMessages';
import { AUTH_COOKIES, REFRESH_TOKEN_MAX_AGE_SECONDS, SESSION_REFRESHED_HEADER } from '@/lib/auth/authCookies';
import { SpringAuthError } from '@/lib/auth/springAuth';

import { config, proxy } from './proxy';

const createWizard = vi.hoisted(() => ({ on: false }));
vi.mock('@/lib/unreleasedPages', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/unreleasedPages')>()),
    showsCreateWizard: () => createWizard.on,
}));

const refresh = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth/springAuth', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/auth/springAuth')>();
    return { ...actual, springAuth: { ...actual.springAuth, refresh: (...a: unknown[]) => refresh(...a) } };
});

function request(cookies: Partial<Record<keyof typeof AUTH_COOKIES, string>> = {}, url = 'http://localhost/feed') {
    const req = new NextRequest(url);
    if (cookies.accessToken) req.cookies.set(AUTH_COOKIES.accessToken, cookies.accessToken);
    if (cookies.refreshToken) req.cookies.set(AUTH_COOKIES.refreshToken, cookies.refreshToken);
    return req;
}

beforeEach(() => {
    refresh.mockReset();
    createWizard.on = false;
});

describe('proxy', () => {
    describe('with the create wizard on', () => {
        beforeEach(() => {
            createWizard.on = true;
        });

        it('lets a signed-out visitor open /events/new', async () => {
            const res = await proxy(request({}, 'http://localhost/events/new?step=plan'));
            expect(res.headers.get('location')).toBeNull();
            expect(res.status).toBe(200);
        });

        it('still passes a signed-in visitor their token', async () => {
            const res = await proxy(request({ accessToken: 'jwt' }, 'http://localhost/events/new'));
            expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBe('jwt');
        });

        it('keeps every other events page behind sign-in', async () => {
            const res = await proxy(request({}, 'http://localhost/events/abc/manage'));
            expect(new URL(res.headers.get('location')!).pathname).toBe('/login');
        });
    });

    it('does not call Spring when a fresh access-token cookie is present', async () => {
        const res = await proxy(request({ accessToken: 'at-1', refreshToken: 'rt' }));
        expect(refresh).not.toHaveBeenCalled();
        expect(res.status).toBe(200);
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBe('at-1');
    });

    it('refreshes when the access-token cookie has expired', async () => {
        refresh.mockResolvedValue({ accessToken: 'at-2', refreshToken: 'rt' });
        const res = await proxy(request({ refreshToken: 'rt' }));
        expect(refresh).toHaveBeenCalledTimes(1);
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBe('at-2');
        expect(res.cookies.get(AUTH_COOKIES.accessToken)?.value).toBe('at-2');
    });

    it('tells the page when it has just refreshed', async () => {
        refresh.mockResolvedValue({ accessToken: 'at-2', refreshToken: 'rt' });
        const res = await proxy(request({ refreshToken: 'rt' }));
        expect(res.headers.get(`x-middleware-request-${SESSION_REFRESHED_HEADER}`)).toBe('1');
    });

    it('does not when it reused the access-token cookie, whatever the browser sent', async () => {
        const req = new NextRequest('http://localhost/feed', { headers: { [SESSION_REFRESHED_HEADER]: '1' } });
        req.cookies.set(AUTH_COOKIES.accessToken, 'at-1');
        req.cookies.set(AUTH_COOKIES.refreshToken, 'rt');
        const res = await proxy(req);
        expect(res.headers.get(`x-middleware-request-${SESSION_REFRESHED_HEADER}`)).toBeNull();
    });

    it('keeps the refresh cookie after the browser closes', async () => {
        refresh.mockResolvedValue({ accessToken: 'at-2', refreshToken: 'rt' });
        const res = await proxy(request({ refreshToken: 'rt' }));
        expect(res.cookies.get(AUTH_COOKIES.refreshToken)?.maxAge).toBe(REFRESH_TOKEN_MAX_AGE_SECONDS);
    });

    it('logs out only when Spring says the refresh token is invalid', async () => {
        refresh.mockRejectedValue(new SpringAuthError(401, null));
        const res = await proxy(request({ refreshToken: 'rt' }));
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toContain('/login');
        expect(res.cookies.get(AUTH_COOKIES.refreshToken)?.value).toBe('');
    });

    it.each([
        ['429', new SpringAuthError(429, null)],
        ['503', new SpringAuthError(503, null)],
        ['network', new TypeError('fetch failed')],
    ])('keeps the session on a transient refresh failure (%s)', async (_label, error) => {
        refresh.mockRejectedValue(error);
        const res = await proxy(request({ refreshToken: 'rt' }));
        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
        expect(res.cookies.get(AUTH_COOKIES.refreshToken)).toBeUndefined();
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBeNull();
    });

    it('redirects to login with no cookies at all', async () => {
        const res = await proxy(request());
        expect(refresh).not.toHaveBeenCalled();
        expect(res.status).toBe(307);
    });

    it('sends a signed-out visit to /business to login', async () => {
        const res = await proxy(request({}, 'http://localhost/business'));
        expect(res.status).toBe(307);
        expect(new URL(res.headers.get('location') ?? '').pathname).toBe('/login');
    });

    it('redirects a signed-out visit to /events/new to login with the destination in next', async () => {
        const res = await proxy(request({}, 'http://localhost/events/new?step=plan'));
        expect(res.status).toBe(307);
        const location = new URL(res.headers.get('location') ?? '');
        expect(location.pathname).toBe('/login');
        expect(location.searchParams.get('next')).toBe('/events/new?step=plan');
    });

    it('moves a carried signup source from next onto the login page', async () => {
        const src = encodeURIComponent('{"landingPage":"/"}');
        const res = await proxy(request({}, `http://localhost/events/new?type=wedding&src=${src}`));
        const location = new URL(res.headers.get('location') ?? '');
        expect(location.searchParams.get('next')).toBe('/events/new?type=wedding');
        expect(location.searchParams.get('src')).toBe('{"landingPage":"/"}');
    });

    it('renders an English occasion page in English for a visitor with no preference', async () => {
        const res = await proxy(request({}, 'http://localhost/weddings'));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('en');
    });

    it('renders a Greek occasion page in Greek', async () => {
        const res = await proxy(request({}, 'http://localhost/el/gamos'));
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
    });
});

describe('proxy occasion page locale', () => {
    function occasionRequest(url: string, { cookie, acceptLanguage }: { cookie?: string; acceptLanguage?: string } = {}) {
        const req = new NextRequest(url, acceptLanguage ? { headers: { 'accept-language': acceptLanguage } } : undefined);
        if (cookie) req.cookies.set(localeCookieName, cookie);
        return req;
    }

    it('sends a Greek browser to the Greek URL, keeping the query string', async () => {
        const res = await proxy(occasionRequest('http://localhost/weddings?src=ad', { acceptLanguage: 'el-GR,el;q=0.9,en;q=0.8' }));
        expect(res.status).toBe(307);
        const location = new URL(res.headers.get('location') ?? '');
        expect(location.pathname).toBe('/el/gamos');
        expect(location.searchParams.get('src')).toBe('ad');
    });

    it('sends a saved Greek choice to the Greek URL over an English browser', async () => {
        const res = await proxy(occasionRequest('http://localhost/weddings', { cookie: 'el', acceptLanguage: 'en-US' }));
        expect(res.status).toBe(307);
        expect(new URL(res.headers.get('location') ?? '').pathname).toBe('/el/gamos');
    });

    it('keeps a saved English choice on the English URL over a Greek browser', async () => {
        const res = await proxy(occasionRequest('http://localhost/weddings', { cookie: 'en', acceptLanguage: 'el-GR' }));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('en');
    });

    it('does not redirect the Greek URL for an English browser', async () => {
        const res = await proxy(occasionRequest('http://localhost/el/gamos', { acceptLanguage: 'en-US' }));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
    });
});

describe('proxy landing locale', () => {
    function landingRequest({ cookie, acceptLanguage, url = 'http://localhost/' }: { cookie?: string; acceptLanguage?: string; url?: string } = {}) {
        const req = new NextRequest(url, acceptLanguage ? { headers: { 'accept-language': acceptLanguage } } : undefined);
        if (cookie) req.cookies.set(localeCookieName, cookie);
        return req;
    }

    it('sends a Greek browser from / to /el', async () => {
        const res = await proxy(landingRequest({ acceptLanguage: 'el-GR,el;q=0.9,en;q=0.8' }));
        expect(res.status).toBe(307);
        expect(new URL(res.headers.get('location') ?? '').pathname).toBe('/el');
    });

    it('sends a saved Greek choice from / to /el over an English browser', async () => {
        const res = await proxy(landingRequest({ cookie: 'el', acceptLanguage: 'en-US' }));
        expect(res.status).toBe(307);
        expect(new URL(res.headers.get('location') ?? '').pathname).toBe('/el');
    });

    it('keeps a saved English choice on / over a Greek browser', async () => {
        const res = await proxy(landingRequest({ cookie: 'en', acceptLanguage: 'el-GR' }));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('en');
    });

    it('keeps a visitor with no language preference on /', async () => {
        const res = await proxy(landingRequest());
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('en');
    });

    it('keeps the query string when redirecting', async () => {
        const res = await proxy(landingRequest({ acceptLanguage: 'el', url: 'http://localhost/?utm_source=mail' }));
        const location = new URL(res.headers.get('location') ?? '');
        expect(location.pathname).toBe('/el');
        expect(location.searchParams.get('utm_source')).toBe('mail');
    });

    it('does not redirect /el for an English browser', async () => {
        const res = await proxy(landingRequest({ acceptLanguage: 'en-US', url: 'http://localhost/el' }));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
    });
});

describe('proxy shared link locale', () => {
    function sharedLinkRequest(url: string, cookie?: string) {
        const req = new NextRequest(url, { headers: { 'accept-language': 'en-US' } });
        if (cookie) req.cookies.set(localeCookieName, cookie);
        return req;
    }

    it("opens a shared link in the link's language and remembers it", async () => {
        const res = await proxy(sharedLinkRequest('http://localhost/q/token?lang=el'));
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
        expect(res.cookies.get(localeCookieName)?.value).toBe('el');
    });

    it('does the same for invite links', async () => {
        const res = await proxy(sharedLinkRequest('http://localhost/invite/token?lang=el'));
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
    });

    it("keeps a visitor's saved language over the link's", async () => {
        const res = await proxy(sharedLinkRequest('http://localhost/q/token?lang=el', 'en'));
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBeNull();
        expect(res.cookies.get(localeCookieName)).toBeUndefined();
    });

    it('ignores an unknown language', async () => {
        const res = await proxy(sharedLinkRequest('http://localhost/q/token?lang=fr'));
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBeNull();
    });

    it('ignores the parameter outside shared links', async () => {
        const res = await proxy(sharedLinkRequest('http://localhost/login?lang=el'));
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBeNull();
    });
});

describe('proxy partner page locale', () => {
    function partnerRequest(url: string, acceptLanguage: string) {
        return new NextRequest(url, { headers: { 'accept-language': acceptLanguage } });
    }

    it('renders /el/epaggelmaties in Greek for an English browser', async () => {
        const res = await proxy(partnerRequest('http://localhost/el/epaggelmaties', 'en-US'));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
    });

    it('renders /for-business in English for a Greek browser, without redirecting', async () => {
        const res = await proxy(partnerRequest('http://localhost/for-business', 'el-GR'));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('en');
    });

    it('renders /el/qr-code-gamou in Greek for an English browser', async () => {
        const res = await proxy(partnerRequest('http://localhost/el/qr-code-gamou', 'en-US'));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
    });

    it('renders /qr-code-for-wedding-photos in English for a Greek browser, without redirecting', async () => {
        const res = await proxy(partnerRequest('http://localhost/qr-code-for-wedding-photos', 'el-GR'));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('en');
    });

    it.each([
        ['/digital-invitations', 'el-GR', 'en'],
        ['/social-feed', 'el-GR', 'en'],
        ['/qr-photo-sharing', 'el-GR', 'en'],
        ['/el/ilektroniko-prosklitirio', 'en-US', 'el'],
        ['/el/social-feed', 'en-US', 'el'],
        ['/el/qr-photo-upload', 'en-US', 'el'],
    ])('renders %s in its own language for a %s browser', async (path, browser, locale) => {
        const res = await proxy(partnerRequest(`http://localhost${path}`, browser));
        expect(res.status).toBe(200);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe(locale);
    });
});

describe('proxy legal page locale', () => {
    function legalRequest(url: string, { cookie, acceptLanguage }: { cookie?: string; acceptLanguage?: string } = {}) {
        const req = new NextRequest(url, acceptLanguage ? { headers: { 'accept-language': acceptLanguage } } : undefined);
        if (cookie) req.cookies.set(localeCookieName, cookie);
        return req;
    }

    it('renders the Greek URL from the English page, in Greek', async () => {
        const res = await proxy(legalRequest('http://localhost/el/legal/privacy', { acceptLanguage: 'en-US' }));
        expect(new URL(res.headers.get('x-middleware-rewrite') ?? '').pathname).toBe('/legal/privacy');
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
    });

    it('does the same for the contact page', async () => {
        const res = await proxy(legalRequest('http://localhost/el/contact'));
        expect(new URL(res.headers.get('x-middleware-rewrite') ?? '').pathname).toBe('/contact');
    });

    it('renders the English URL in English for a visitor with no preference', async () => {
        const res = await proxy(legalRequest('http://localhost/legal/terms'));
        expect(res.status).toBe(200);
        expect(res.headers.get('x-middleware-rewrite')).toBeNull();
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('en');
    });

    it('sends a Greek browser to the Greek URL, keeping the query string', async () => {
        const res = await proxy(legalRequest('http://localhost/legal/withdrawal-terms?version=2026-10-28', { acceptLanguage: 'el-GR' }));
        expect(res.status).toBe(307);
        const location = new URL(res.headers.get('location') ?? '');
        expect(location.pathname).toBe('/el/legal/withdrawal-terms');
        expect(location.searchParams.get('version')).toBe('2026-10-28');
    });

    it('keeps a saved English choice on the English URL', async () => {
        const res = await proxy(legalRequest('http://localhost/legal/cookies', { cookie: 'en', acceptLanguage: 'el-GR' }));
        expect(res.status).toBe(200);
    });
});

describe('proxy wedding QR page earlier URLs', () => {
    it.each(['/wedding-qr-code', '/en/wedding-qr-code'])('sends %s to the current URL for good, keeping the query string', async (from) => {
        const res = await proxy(new NextRequest(`http://localhost${from}?utm_source=instagram`));
        expect(res.status).toBe(308);
        const location = new URL(res.headers.get('location') ?? '');
        expect(location.pathname).toBe('/qr-code-for-wedding-photos');
        expect(location.searchParams.get('utm_source')).toBe('instagram');
    });
});

describe('proxy wedding QR page on the production site', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it.each(['/qr-code-for-wedding-photos', '/el/qr-code-gamou'])('serves %s', async (path) => {
        vi.stubEnv('VERCEL_ENV', 'production');
        const res = await proxy(new NextRequest(`http://localhost${path}?utm_source=instagram`));
        expect(res.status).toBe(200);
    });

    it('moves /wedding-qr-code to the current URL for good, keeping the query string', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        const res = await proxy(new NextRequest('http://localhost/wedding-qr-code?utm_source=instagram'));
        expect(res.status).toBe(308);
        const location = new URL(res.headers.get('location') ?? '');
        expect(location.pathname).toBe('/qr-code-for-wedding-photos');
        expect(location.searchParams.get('utm_source')).toBe('instagram');
    });
});

describe('proxy invitation editor', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it('starts a draft signed out, without sending the visit to login', async () => {
        const res = await proxy(new NextRequest('http://localhost/save-my-date/editor?theme=olive'));
        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
    });

    it('opens a draft signed out', async () => {
        const res = await proxy(new NextRequest('http://localhost/save-my-date/editor/draft-1'));
        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
    });

    it('hands a signed-in visit its session for the prefetch', async () => {
        const res = await proxy(request({ accessToken: 'at-1', refreshToken: 'rt' }, 'http://localhost/save-my-date/editor/draft-1'));
        expect(res.status).toBe(200);
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBe('at-1');
    });

    it('lets the production site show its not-found page', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        const res = await proxy(new NextRequest('http://localhost/save-my-date/editor/draft-1'));
        expect(res.status).toBe(200);
    });
});

describe('proxy trying a design', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
    });

    it.each(['/try?design=olive&lang=el', '/try/trial-1'])('opens %s signed out', async (path) => {
        const res = await proxy(new NextRequest(`http://localhost${path}`));
        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
    });

    // The answer to a page asked for before signing in can arrive after it: it must not take the new session away.
    it.each(['/try/trial-1', '/feed'])('touches no session cookie on %s when the browser sent none', async (path) => {
        const res = await proxy(request({}, `http://localhost${path}`));
        expect(res.headers.getSetCookie().filter((cookie) => cookie.startsWith('storywall_'))).toEqual([]);
    });

    it.each(['/try/trial-1', '/feed'])('drops the session cookie Spring refused on %s', async (path) => {
        refresh.mockRejectedValue(new SpringAuthError(401, null));
        const res = await proxy(request({ refreshToken: 'dead' }, `http://localhost${path}`));
        expect(res.cookies.get(AUTH_COOKIES.refreshToken)?.value).toBe('');
    });

    it.each(['/try', '/try/trial-1'])('hands a signed-in visit to %s its session', async (path) => {
        const res = await proxy(request({ accessToken: 'at-1', refreshToken: 'rt' }, `http://localhost${path}`));
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBe('at-1');
    });

    it.each([
        ['signed out', {}],
        ['signed in', { accessToken: 'at-1', refreshToken: 'rt' }],
        ['with a session the server could not renew', { refreshToken: 'rt' }],
    ] as [string, Parameters<typeof request>[0]][])("opens in its link's language, %s, and remembers it", async (_, cookies) => {
        refresh.mockRejectedValue(new Error('unreachable'));
        const res = await proxy(request(cookies, 'http://localhost/try?design=olive&lang=el'));
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
        expect(res.cookies.get(localeCookieName)?.value).toBe('el');
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBe(cookies?.accessToken ?? null);
    });

    // Its first texts are written in this language, so a Greek page must not start an English invitation.
    it("opens in its link's language for a visitor whose browser holds another one", async () => {
        const saved = request({}, 'http://localhost/try?design=olive&lang=el');
        saved.cookies.set(localeCookieName, 'en');
        const res = await proxy(saved);
        expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBe('el');
        expect(res.cookies.get(localeCookieName)?.value).toBe('el');
    });

    it("keeps an account's saved language over the link's, and ignores an unknown one", async () => {
        const saved = request({ accessToken: 'at-1', refreshToken: 'rt' }, 'http://localhost/try?design=olive&lang=el');
        saved.cookies.set(localeCookieName, 'en');
        const unknown = request({}, 'http://localhost/try?design=olive&lang=fr');
        unknown.cookies.set(localeCookieName, 'en');
        for (const req of [saved, unknown, request({}, 'http://localhost/try?design=olive&lang=fr')]) {
            const res = await proxy(req);
            expect(res.headers.get(`x-middleware-request-${PUBLIC_LOCALE_HEADER}`)).toBeNull();
            expect(res.cookies.get(localeCookieName)).toBeUndefined();
        }
    });

    it('leaves a page whose name only starts the same alone', async () => {
        const res = await proxy(request({ accessToken: 'at-1', refreshToken: 'rt' }, 'http://localhost/trying'));
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBeNull();
    });

    it('lets the production site show its not-found page until launch', async () => {
        vi.stubEnv('VERCEL_ENV', 'production');
        const res = await proxy(request({ accessToken: 'at-1', refreshToken: 'rt' }, 'http://localhost/try'));
        expect(res.status).toBe(200);
        expect(res.headers.get('x-middleware-request-x-storywall-access-token')).toBeNull();
    });
});

describe('proxy matcher', () => {
    function runs(url: string) {
        return unstable_doesMiddlewareMatch({ config, url });
    }

    it('skips the API, Sentry tunnel and static files, as whole segments', () => {
        for (const path of [
            '/api',
            '/api/auth/session',
            '/monitoring',
            '/monitoring?o=1',
            '/_next/static/chunks/a.js',
            '/_next/image',
            '/favicon.ico',
        ]) {
            expect(runs(path)).toBe(false);
        }
    });

    it('runs for pages that only start with those words', () => {
        for (const path of ['/', '/feed', '/el', '/events/e1', '/apiraki-and-eleni', '/monitoring-day', '/maria-giorgos']) {
            expect(runs(path)).toBe(true);
        }
    });
});
