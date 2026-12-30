import type { Locale } from '@/i18n/config';
import type { RsvpReportType } from '@/lib/api/types';
import { DEFAULT_DEMO_EVENT_TYPE_SLUG } from '@/lib/demo/demoEventTypes';
import { demoEventBasePath } from '@/lib/demo/demoRouting';
import { SHARE_LOCALE_PARAM } from '@/lib/shareLinks';
import type { SiteProduct } from '@/lib/site/products';

type RouteQueryValue = string | number | boolean | null | undefined;

export type CheckoutIntent = 'upgrade' | 'storage' | 'extension';
// The Add-ons page opens with this feature add-on already ticked (KAN-82).
export const ADDONS_PRESELECT_PARAM = 'add';
// 'billing' is kept as an alias for the plan section so existing links keep working.
export type ManageTab =
    'billing' | 'coverage' | 'danger' | 'gift' | 'invitation' | 'members' | 'orders' | 'overview' | 'plan' | 'rsvp' | 'settings' | 'theme';

// The demo event lives outside the real /events/{eventId} tree (which proxy.ts protects
// behind a real session) — see docs/superpowers/plans/2026-09-05-demo-event.md, design note 1.
function eventBasePath(eventId: string): string {
    return demoEventBasePath(eventId) ?? `/events/${eventId}`;
}

function withQuery(pathname: string, params: Record<string, RouteQueryValue>): string {
    const searchParams = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
        if (value === null || value === undefined || value === '') continue;
        searchParams.set(key, String(value));
    }

    const query = searchParams.toString();
    return query ? `${pathname}?${query}` : pathname;
}

export const routes = {
    landing: '/',
    feed: '/feed',
    eventNotFound: '/event-not-found',
    login: '/login',
    register: '/register',
    verifyEmail: '/verify-email',
    forgotPassword: '/forgot-password',
    resetPassword: '/reset-password',
    // Straight to the demo's feed: /demo and /demo/{slug} only redirect there, which costs a round trip.
    demo: `/demo/${DEFAULT_DEMO_EVENT_TYPE_SLUG}/feed`,
    demoEventType: (eventTypeSlug: string) => `/demo/${eventTypeSlug}/feed`,
    // The demo's guest upload page (what the event's QR code opens) and its photo gallery.
    demoUpload: (eventTypeSlug: string) => `/demo/${eventTypeSlug}/upload`,
    demoGallery: (eventTypeSlug: string) => `/demo/${eventTypeSlug}/tools/gallery`,
    invite: '/invite',
    // The Save my date editor: a draft, or a new draft from a theme.
    saveMyDateEditor: (draftId: string) => `/save-my-date/editor/${draftId}`,
    // The editor, going on to publish as soon as it opens (back from signing in or paying).
    saveMyDateEditorPublish: (draftId: string) => withQuery(`/save-my-date/editor/${draftId}`, { publish: 1 }),
    saveMyDateEditorStart: (themeSlug: string) => withQuery('/save-my-date/editor', { theme: themeSlug }),
    // A design's live demo: today's invitation on a sample event.
    saveMyDateDemo: (themeSlug: string) => `/save-my-date/demo/${themeSlug}`,
    // The editor on a design, before signing in, in the language of the page that links to it; then on the started invitation.
    tryDesign: (slug: string, locale: Locale) => withQuery('/try', { design: slug, [SHARE_LOCALE_PARAM]: locale }),
    tryTrial: (id: string) => `/try/${id}`,
    home: '/home',
    profile: '/profile',
    // The vendor's page across their events (spec 2026-11-01). /partner redirects here.
    business: '/business',
    // A section of the business page to scroll to on arrival (see useBusinessSectionTarget).
    businessSection: (section: 'printPrices') => withQuery('/business', { section }),
    events: {
        // run: the wizard run the entry belongs to (see CREATE_EVENT_RUN_PARAM).
        // product: what the visitor chose on a landing page, one of SITE_PRODUCTS (lib/site/products.ts).
        new: (
            params: {
                step?: string | null;
                run?: string | null;
                type?: string | null;
                plan?: string | null;
                option?: string | null;
                code?: string | null;
                product?: SiteProduct | null;
            } = {},
        ) => withQuery('/events/new', params),
        manage: (eventId: string, params: { tab?: ManageTab | null; section?: string | null; cancelled?: boolean | null } = {}) =>
            withQuery(`${eventBasePath(eventId)}/manage`, params),
        // Share/join QR link management — pulled out of the Members section the
        // same way the gallery upload code lives on its own page, linked from a
        // compact pointer instead of an embedded panel.
        invitationsQr: (eventId: string) => `${eventBasePath(eventId)}/manage/qr`,
        // The printable card for one share link or the gallery QR (QR card templates, 2026-10-28).
        qrCard: (eventId: string, qrLinkId: string) => `${eventBasePath(eventId)}/manage/qr/${qrLinkId}/card`,
        // The host's vendor links and joined vendors (vendors spec 2026-10-19); VENDOR_JOINED links here.
        manageVendors: (eventId: string) => `${eventBasePath(eventId)}/manage/vendors`,
        // The printable gift claim card.
        giftCard: (eventId: string) => `${eventBasePath(eventId)}/manage/gift/card`,
        // `from` records where the report was opened from so Close (useRsvpReportPage)
        // can return there; omitted (manage) is the default and carries no param.
        rsvpReport: (eventId: string, reportType: RsvpReportType, from?: 'vendor') =>
            withQuery(`${eventBasePath(eventId)}/manage/rsvp/reports/${reportType}`, { from }),
        tools: {
            // Only redirects now (KAN-227): hosts land on manage?tab=rsvp. Kept for old links.
            rsvp: (eventId: string) => `${eventBasePath(eventId)}/tools/rsvp`,
            // session: open the form on that session's question (Today's schedule's RSVP button).
            rsvpSubmit: (eventId: string, attending?: 'attending' | 'not-attending' | null, params: { session?: string | null } = {}) =>
                withQuery(`${eventBasePath(eventId)}/tools/rsvp/submit`, { attending, ...params }),
            gallery: (eventId: string) => `${eventBasePath(eventId)}/tools/gallery`,
            playlist: (eventId: string) => `${eventBasePath(eventId)}/tools/playlist`,
            quiz: (eventId: string) => `${eventBasePath(eventId)}/tools/quiz`,
            heOrShe: (eventId: string) => `${eventBasePath(eventId)}/tools/he-or-she`,
            gifts: (eventId: string) => `${eventBasePath(eventId)}/tools/gifts`,
            schedule: (eventId: string, params: { section?: string | null } = {}) => withQuery(`${eventBasePath(eventId)}/tools/schedule`, params),
            wishbook: (eventId: string) => `${eventBasePath(eventId)}/tools/wishbook`,
            vendors: (eventId: string) => `${eventBasePath(eventId)}/tools/vendors`,
            // section: a part of the page to scroll to on arrival (VendorPageSection).
            vendorMe: (eventId: string, params: { section?: string | null } = {}) => withQuery(`${eventBasePath(eventId)}/tools/vendors/me`, params),
            playlistLive: (eventId: string) => `${eventBasePath(eventId)}/tools/playlist/live`,
        },
        storySchedule: (eventId: string) => `${eventBasePath(eventId)}/story/schedule`,
        // The .ics file for one calendar entry; no session = the event's own date.
        calendar: (eventId: string, session?: string | null) => withQuery(`${eventBasePath(eventId)}/calendar`, { session }),
        location: (eventId: string, role?: 'main' | 'secondary' | null) => `${eventBasePath(eventId)}/location${role ? `/${role}` : ''}`,
        // compose: opens the composer in that mode (lib/announcementComposer.ts). edit: opens edit mode (lib/feedEditLink.ts).
        // view: opens that mode (lib/feedMode.ts). section: scrolls to that section once it's drawn (KAN-320).
        feed: (
            eventId: string,
            params: {
                post?: string | null;
                sheet?: 'role' | null;
                compose?: 'announcement' | null;
                edit?: 'blocks' | null;
                view?: 'invitation' | 'feed' | null;
                section?: string | null;
            } = {},
        ) => withQuery(`${eventBasePath(eventId)}/feed`, params),
        settingsAddons: (eventId: string, { add }: { add?: string | null } = {}) =>
            withQuery(`${eventBasePath(eventId)}/settings/addons`, { [ADDONS_PRESELECT_PARAM]: add }),
        // code: the plan (upgrade) or paid service (storage); option: the upgrade's or extension's coverage option id.
        checkoutReview: (eventId: string, intent: CheckoutIntent, { code, option }: { code?: string | null; option?: string | null } = {}) =>
            withQuery(`${eventBasePath(eventId)}/checkout/review`, { intent, code, option }),
        checkoutSuccess: (eventId: string, orderId?: string | null) => withQuery(`${eventBasePath(eventId)}/checkout/success`, { orderId }),
        checkoutCancelled: (eventId: string) => `${eventBasePath(eventId)}/checkout/cancelled`,
    },
    admin: '/admin',
    // Admin only.
    saveMyDateAdmin: {
        root: '/admin/save-my-date',
        themes: '/admin/save-my-date/themes',
        // The one theme editor: the theme on a sample feed, with its design at the side.
        themeFeed: (themeId: string) => `/admin/save-my-date/themes/${themeId}/feed`,
        fonts: '/admin/save-my-date/fonts',
        fontPairings: '/admin/save-my-date/font-pairings',
        texts: '/admin/save-my-date/texts',
    },
    reportContent: '/report-content',
    notifications: '/notifications',
    // Public. No version: the current terms; a paid order links the version it acknowledged.
    legal: {
        withdrawalTerms: (version?: string | null) => withQuery('/legal/withdrawal-terms', { version }),
        communityGuidelines: () => '/legal/community-guidelines',
        terms: () => '/legal/terms',
        privacy: () => '/legal/privacy',
        cookies: () => '/legal/cookies',
    },
    // Public.
    contact: '/contact',
    // next: a page of the event to land on after joining (KAN-246); followed only inside that event.
    inviteToken: (token: string, params: { next?: string | null } = {}) => withQuery(`/invite/${token}`, params),
    // The page a scanned event code opens. choice opens one of its forms straight away.
    qrCode: (token: string, params: { choice?: 'upload' } = {}) => withQuery(`/q/${token}`, params),
    // A join link's feed for a guest with no account (KAN-246).
    qrFeed: (token: string) => `/q/${token}/feed`,
    // Public: where a gift card's QR leads.
    giftClaim: (token: string) => `/gift/${token}`,
    auth: {
        login: (
            params: {
                invite?: string | null;
                email?: string | null;
                passwordChanged?: string | null;
                accountDeleted?: string | null;
                next?: string | null;
            } = {},
        ) => withQuery('/login', params),
        register: (params: { invite?: string | null; email?: string | null; next?: string | null } = {}) => withQuery('/register', params),
    },
} as const;

// A real event's feed, /events/{eventId}/feed (not the demo's).
export function isEventFeedPath(pathname: string | null): boolean {
    return /^\/events\/[^/]+\/feed\/?$/.test(pathname ?? '');
}
