import { NextRequest, NextResponse } from 'next/server';

import { defaultLocale, type Locale, localeCookieMaxAge, localeCookieName } from '@/i18n/config';
import { getLegalPagePath, getPublicLandingPath, legalPageForPath, type LegalPagePath, publicPageLocale } from '@/i18n/publicLocale';
import { PUBLIC_LOCALE_HEADER } from '@/i18n/publicMessages';
import { resolveLocale } from '@/i18n/resolveLocale';
import {
    ACCESS_TOKEN_HEADER,
    ACCESS_TOKEN_MAX_AGE_SECONDS,
    AUTH_COOKIES,
    baseCookieOptions,
    REFRESH_TOKEN_MAX_AGE_SECONDS,
    SESSION_REFRESHED_HEADER,
} from '@/lib/auth/authCookies';
import { AUTH_RETURN_PATH_PARAM } from '@/lib/auth/returnPath';
import { clientIpFrom, springAuth, SpringAuthError } from '@/lib/auth/springAuth';
import { type Occasion, occasionPageForPath, occasionPath } from '@/lib/occasions/occasions';
import { qrWeddingMovedPath, qrWeddingRedirectPath } from '@/lib/qrWeddingPage';
import { routes } from '@/lib/routes';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';
import { isSharedLinkPath, readShareLocale, SHARE_LOCALE_PARAM } from '@/lib/shareLinks';
import { takeVisitSourceParam, VISIT_SOURCE_PARAM } from '@/lib/signupSource';
import { isTryDesignPath } from '@/lib/tryDesignAddress';
import { showsTryDesign } from '@/lib/tryDesignRelease';
import { showsCreateWizard } from '@/lib/unreleasedPages';

// Explicit allowlist, not a denylist: every prefix listed here requires a
// valid session, and everything else passes through untouched. A new
// protected route has to be added here deliberately rather than relying on
// an exclusion pattern that could silently leave a public route ungated —
// or, worse, gate one that was meant to stay public.
const PROTECTED_PREFIXES = ['/admin', '/feed', '/home', '/notifications', '/profile', '/business', '/partner', '/event-not-found', '/post/'];

// The Save my date editor opens signed out too: a visitor edits first and signs in to publish. A
// session, when there is one, is still handed to the page for its prefetch. On the production site
// before launch it 404s like the rest of Save my date.
const SAVE_MY_DATE_EDITOR_PREFIX = '/save-my-date/editor';

// Pages that open for everyone and still pass a session, if there is one, on for the page's
// prefetch: the create wizard (KAN-197), trying a design and the Save my date editor.
function isOpenToVisitors(pathname: string): boolean {
    if (pathname === routes.events.new() && showsCreateWizard()) return true;
    if (isTryDesignPath(pathname) && showsTryDesign()) return true;
    return pathname.startsWith(SAVE_MY_DATE_EDITOR_PREFIX) && showsSaveMyDate();
}

function isProtectedPath(pathname: string): boolean {
    if (PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) return true;
    if (isOpenToVisitors(pathname)) return false;
    // Every /events/... route (new, checkout, settings) needs a session. The
    // client gate on /events/new only adds role and email-verification checks.
    return pathname.startsWith('/events/');
}

interface CookieWrite {
    name: string;
    value: string;
    options: ReturnType<typeof baseCookieOptions> & { maxAge?: number };
}

type SessionResolution =
    | { kind: 'ok'; accessToken: string; cookies: CookieWrite[] }
    | { kind: 'signed-out' }
    // Spring couldn't answer (rate limited, down, unreachable). The refresh
    // token may well still be valid, so this must not be treated as a logout.
    | { kind: 'unavailable' };

async function resolveSession(request: NextRequest): Promise<SessionResolution> {
    // The access-token cookie's maxAge matches the JWT's lifetime, so its
    // presence means Spring would accept it. Reusing it instead of refreshing
    // on every request matters because Next runs this for every prefetch as
    // well as every navigation, and every one of those refreshes reaches
    // Spring from this server's address rather than the user's.
    const accessToken = request.cookies.get(AUTH_COOKIES.accessToken)?.value;
    if (accessToken) return { kind: 'ok', accessToken, cookies: [] };

    const refreshToken = request.cookies.get(AUTH_COOKIES.refreshToken)?.value;
    if (!refreshToken) return { kind: 'signed-out' };

    try {
        const locale = resolveLocale(request.cookies.get(localeCookieName)?.value, request.headers.get('accept-language'));
        const auth = await springAuth.refresh(refreshToken, locale, clientIpFrom(request.headers));
        const cookies: CookieWrite[] = [
            {
                name: AUTH_COOKIES.accessToken,
                value: auth.accessToken,
                options: { ...baseCookieOptions(), maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS },
            },
        ];
        if (auth.refreshToken) {
            cookies.push({
                name: AUTH_COOKIES.refreshToken,
                value: auth.refreshToken,
                options: { ...baseCookieOptions(), maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS },
            });
        }
        return { kind: 'ok', accessToken: auth.accessToken, cookies };
    } catch (error) {
        if (error instanceof SpringAuthError && error.status === 401) return { kind: 'signed-out' };
        return { kind: 'unavailable' };
    }
}

// `/` is the default-locale landing page. A visitor whose saved choice or
// browser language is another locale goes to that locale's page instead.
// Picking the default locale in the switcher saves the cookie that keeps
// them on `/`.
function preferredLandingRedirect(request: NextRequest): NextResponse | null {
    const locale = resolveLocale(request.cookies.get(localeCookieName)?.value, request.headers.get('accept-language'));
    if (locale === defaultLocale) return null;

    const url = request.nextUrl.clone();
    url.pathname = getPublicLandingPath(locale);
    return NextResponse.redirect(url);
}

// Contact and legal pages have one URL per language (`/legal/terms`, `/el/legal/terms`) but live
// once, at the English path: the Greek URL renders that page in Greek. Like `/`, the English URL
// sends a visitor whose saved choice or browser language is another locale to that locale's URL.
function legalPageResponse(request: NextRequest, { path, locale }: { path: LegalPagePath; locale: Locale }): NextResponse {
    if (locale === defaultLocale) {
        const preferred = resolveLocale(request.cookies.get(localeCookieName)?.value, request.headers.get('accept-language'));
        if (preferred !== defaultLocale) {
            const url = request.nextUrl.clone();
            url.pathname = getLegalPagePath(path, preferred);
            return NextResponse.redirect(url);
        }
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(PUBLIC_LOCALE_HEADER, locale);
    if (locale === defaultLocale) return NextResponse.next({ request: { headers: requestHeaders } });

    const url = request.nextUrl.clone();
    url.pathname = path;
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
}

// Occasion pages have one URL per language (`/weddings`, `/el/gamos`). Like `/`, the English URL
// sends a visitor whose saved choice or browser language is another locale to that locale's URL.
function preferredOccasionRedirect(request: NextRequest, { occasion, locale }: { occasion: Occasion; locale: Locale }): NextResponse | null {
    if (locale !== defaultLocale) return null;
    const preferred = resolveLocale(request.cookies.get(localeCookieName)?.value, request.headers.get('accept-language'));
    if (preferred === defaultLocale) return null;

    const url = request.nextUrl.clone();
    url.pathname = occasionPath(occasion, preferred);
    return NextResponse.redirect(url);
}

// A shared link opens in the sharer's language, and trying a design in the language of the page its link
// was on. The rest of the visit stays in it. A visitor who already picked a language keeps theirs.
function sharedLinkLocale(request: NextRequest): Locale | null {
    const { pathname } = request.nextUrl;
    if (!isSharedLinkPath(pathname) && !(isTryDesignPath(pathname) && showsTryDesign())) return null;
    if (request.cookies.get(localeCookieName)?.value) return null;
    return linkLocale(request);
}

const linkLocale = (request: NextRequest): Locale | null => readShareLocale(request.nextUrl.searchParams.get(SHARE_LOCALE_PARAM));

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    if (pathname === '/') {
        const redirect = preferredLandingRedirect(request);
        if (redirect) return redirect;
    }

    const legalPage = legalPageForPath(pathname);
    if (legalPage) return legalPageResponse(request, legalPage);

    // Keeps the query string, so a campaign link to the page still counts its visit.
    const qrWeddingRedirect = qrWeddingRedirectPath(pathname);
    if (qrWeddingRedirect) {
        const url = request.nextUrl.clone();
        url.pathname = qrWeddingRedirect;
        return NextResponse.redirect(url);
    }
    const qrWeddingMoved = qrWeddingMovedPath(pathname);
    if (qrWeddingMoved) {
        const url = request.nextUrl.clone();
        url.pathname = qrWeddingMoved;
        return NextResponse.redirect(url, 308);
    }

    const occasionPage = occasionPageForPath(pathname);
    if (occasionPage) {
        const redirect = preferredOccasionRedirect(request, occasionPage);
        if (redirect) return redirect;
    }

    const publicLocale = publicPageLocale(pathname) ?? occasionPage?.locale;
    if (publicLocale) {
        const requestHeaders = new Headers(request.headers);
        requestHeaders.set(PUBLIC_LOCALE_HEADER, publicLocale);
        return NextResponse.next({ request: { headers: requestHeaders } });
    }
    let shareLocale = sharedLinkLocale(request);
    // The page itself, in the link's language when it has one.
    const requestHeaders = new Headers(request.headers);
    if (shareLocale) requestHeaders.set(PUBLIC_LOCALE_HEADER, shareLocale);
    const rememberLocale = (response: NextResponse) => {
        if (shareLocale) response.cookies.set(localeCookieName, shareLocale, { path: '/', maxAge: localeCookieMaxAge });
        return response;
    };
    const signedOutPage = () => rememberLocale(shareLocale ? NextResponse.next({ request: { headers: requestHeaders } }) : NextResponse.next());
    const openToVisitors = isOpenToVisitors(pathname);
    if (shareLocale && !openToVisitors) return signedOutPage();
    if (!openToVisitors && !isProtectedPath(pathname)) return NextResponse.next();

    const session = await resolveSession(request);

    if (session.kind === 'signed-out') {
        if (openToVisitors) {
            // Without an account, a new design starts in the language of the page its link was on, whatever the browser
            // holds from before: the invitation's first texts are written in it.
            if (isTryDesignPath(pathname)) shareLocale = linkLocale(request);
            if (shareLocale) requestHeaders.set(PUBLIC_LOCALE_HEADER, shareLocale);
            const response = signedOutPage();
            // A refresh token Spring refused is dead: drop it, as the login redirect below does.
            response.cookies.delete(AUTH_COOKIES.accessToken);
            response.cookies.delete(AUTH_COOKIES.refreshToken);
            return response;
        }
        const loginUrl = new URL(routes.login, request.url);
        // A source carried from a landing page goes on the login page, so it is known before the
        // account is created, not only once the visitor comes back to the return path.
        const { search, source } = takeVisitSourceParam(request.nextUrl.search);
        loginUrl.searchParams.set(AUTH_RETURN_PATH_PARAM, `${pathname}${search}`);
        if (source) loginUrl.searchParams.set(VISIT_SOURCE_PARAM, source);
        const redirect = NextResponse.redirect(loginUrl);
        redirect.cookies.delete(AUTH_COOKIES.accessToken);
        redirect.cookies.delete(AUTH_COOKIES.refreshToken);
        return redirect;
    }

    // Without a token the page renders without its server-side prefetch and
    // the client bootstraps through /api/auth/session instead.
    if (session.kind === 'unavailable') return signedOutPage();

    requestHeaders.set(ACCESS_TOKEN_HEADER, session.accessToken);
    // Only this proxy says it refreshed, never the browser.
    requestHeaders.delete(SESSION_REFRESHED_HEADER);
    if (session.cookies.length > 0) requestHeaders.set(SESSION_REFRESHED_HEADER, '1');
    const response = rememberLocale(NextResponse.next({ request: { headers: requestHeaders } }));

    for (const cookie of session.cookies) {
        response.cookies.set(cookie.name, cookie.value, cookie.options);
    }

    return response;
}

export const config = {
    // /monitoring is Sentry's tunnel (next.config.mjs). `api` and `monitoring` skip whole segments only,
    // so a page such as /apiraki-and-eleni still reaches the proxy.
    matcher: ['/((?!_next/static|_next/image|favicon.ico|api(?:/|$)|monitoring(?:/|$)).*)'],
};
