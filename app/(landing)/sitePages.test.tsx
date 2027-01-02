// @vitest-environment node
import { QueryClientProvider } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { prerender } from 'react-dom/static';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeQueryClient } from '@/lib/queryClient';
import { absoluteUrl } from '@/lib/seo';
import { SITE_CONFIG, SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import { SITE_PRODUCTS } from '@/lib/site/products';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

// The real routes, pages, copy and links, down to the HTML the server sends. Only the network, the request's language
// and the old home page are stubbed.
const request = vi.hoisted(() => ({ locale: 'el' as 'el' | 'en', pathname: '/el' }));
vi.mock('next-intl/server', async () => ({
    ...(await import('@/components/occasions/wedding/__fixtures__/intlServerMock')),
    getLocale: async () => request.locale,
}));
vi.mock('next/navigation', async (importOriginal) => ({
    ...(await importOriginal<typeof import('next/navigation')>()),
    usePathname: () => request.pathname,
    useRouter: () => ({ push() {}, replace() {}, refresh() {} }),
    notFound: () => {
        throw new Error('NEXT_NOT_FOUND');
    },
    permanentRedirect: (path: string) => {
        throw new Error(`REDIRECT ${path}`);
    },
}));
const configGet = vi.hoisted(() => vi.fn());
const themesGet = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/serverFetch', () => ({
    serverPublicConfigGet: configGet,
    // The showcase's designs.
    serverPublicCachedGet: themesGet,
    serverPublicCachedGetOrNull: async () => null,
}));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: null, isAuthenticated: false, isBootstrapping: false }) }));
vi.mock('@/components/landing/LandingPage', () => ({ LandingPage: () => <h1>Old home</h1> }));
vi.mock('@/components/occasions/OccasionPage', () => ({ OccasionPage: () => null }));
vi.mock('next/font/google', () => ({ Mynerve: () => ({ className: 'hand-font' }), Source_Sans_3: () => ({ className: 'site-font' }) }));

import GreekInvitation, { generateMetadata as greekInvitationMetadata } from '@/app/(landing)/[slug]/ilektroniko-prosklitirio/page';
import GreekHome, { generateMetadata as greekHomeMetadata } from '@/app/(landing)/[slug]/page';
import GreekQr, { generateMetadata as greekQrMetadata } from '@/app/(landing)/[slug]/qr-photo-upload/page';
import GreekSocialFeed, { generateMetadata as greekSocialFeedMetadata } from '@/app/(landing)/[slug]/social-feed/page';
import EnglishInvitation, { generateMetadata as englishInvitationMetadata } from '@/app/(landing)/digital-invitations/page';
import EnglishHome, { generateMetadata as englishHomeMetadata } from '@/app/(landing)/page';
import EnglishQr, { generateMetadata as englishQrMetadata } from '@/app/(landing)/qr-photo-sharing/page';
import EnglishSocialFeed, { generateMetadata as englishSocialFeedMetadata } from '@/app/(landing)/social-feed/page';

type SiteRoute = {
    path: string;
    twin: string;
    locale: 'el' | 'en';
    h1: string;
    title: string;
    crumb: string | null;
    price: string | null;
    // search: what follows the "?" of the address.
    page: (search?: Record<string, string>) => Promise<ReactNode>;
    metadata: () => Promise<Metadata>;
};

const inGreek = { params: Promise.resolve({ slug: 'el' }) };
const asked = (search: Record<string, string> = {}) => ({ searchParams: Promise.resolve(search) });
const askedInGreek = (search?: Record<string, string>) => ({ ...inGreek, ...asked(search) });

const HOMES: SiteRoute[] = [
    {
        path: '/el',
        twin: '/',
        locale: 'el',
        h1: 'Προσκλητήριο, φωτογραφίες και ευχές για κάθε γιορτή',
        title: 'StoryWall – Προσκλητήριο, φωτογραφίες & ευχές για κάθε γιορτή',
        crumb: null,
        price: null,
        page: (search) => GreekHome(askedInGreek(search)),
        metadata: () => greekHomeMetadata(inGreek),
    },
    {
        path: '/',
        twin: '/el',
        locale: 'en',
        h1: 'Invitations, guest photos and guest book all in one place',
        title: 'Digital Invitations, Guest Photos & Guest Book | StoryWall',
        crumb: null,
        price: null,
        page: (search) => EnglishHome(asked(search)),
        metadata: () => englishHomeMetadata(),
    },
];

const PRODUCTS: SiteRoute[] = [
    {
        path: '/el/ilektroniko-prosklitirio',
        twin: '/digital-invitations',
        locale: 'el',
        h1: 'Ηλεκτρονικό προσκλητήριο για κάθε γιορτή',
        title: 'Ηλεκτρονικό προσκλητήριο με RSVP | StoryWall',
        crumb: 'Ηλεκτρονικό προσκλητήριο',
        price: '75.00',
        page: (search) => GreekInvitation(askedInGreek(search)),
        metadata: () => greekInvitationMetadata(inGreek),
    },
    {
        path: '/digital-invitations',
        twin: '/el/ilektroniko-prosklitirio',
        locale: 'en',
        h1: 'Digital invitations for every event',
        title: 'Digital Invitations with RSVP Tracking | StoryWall',
        crumb: 'Digital invitation',
        price: '75.00',
        page: (search) => EnglishInvitation(asked(search)),
        metadata: () => englishInvitationMetadata(),
    },
    {
        path: '/el/social-feed',
        twin: '/social-feed',
        locale: 'el',
        h1: 'StoryWall Social Feed Ο ιδιωτικός τοίχος της εκδήλωσής σου',
        title: 'Ιδιωτικό social για την εκδήλωσή σου | StoryWall',
        crumb: 'Social Feed',
        price: '89.00',
        page: (search) => GreekSocialFeed(askedInGreek(search)),
        metadata: () => greekSocialFeedMetadata(inGreek),
    },
    {
        path: '/social-feed',
        twin: '/el/social-feed',
        locale: 'en',
        h1: 'StoryWall Social Feed A private feed for your event',
        title: 'Private Social Feed for Weddings & Events | StoryWall',
        crumb: 'Social Feed',
        price: '89.00',
        page: (search) => EnglishSocialFeed(asked(search)),
        metadata: () => englishSocialFeedMetadata(),
    },
    {
        path: '/el/qr-photo-upload',
        twin: '/qr-photo-sharing',
        locale: 'el',
        h1: 'QR CODE για φωτογραφίες',
        title: 'QR code για φωτογραφίες εκδήλωσης | StoryWall',
        crumb: 'QR Photo Upload',
        price: '59.00',
        page: (search) => GreekQr(askedInGreek(search)),
        metadata: () => greekQrMetadata(inGreek),
    },
    {
        path: '/qr-photo-sharing',
        twin: '/el/qr-photo-upload',
        locale: 'en',
        h1: 'QR CODE photo sharing',
        title: 'QR Code Photo Sharing for Events | StoryWall',
        crumb: 'QR Photo Upload',
        price: '59.00',
        page: (search) => EnglishQr(asked(search)),
        metadata: () => englishQrMetadata(),
    },
];

const ALL = [...HOMES, ...PRODUCTS];

async function serverHtml(route: SiteRoute, search?: Record<string, string>): Promise<string> {
    request.locale = route.locale;
    request.pathname = route.path;
    const errors: unknown[] = [];
    const { prelude } = await prerender(
        <QueryClientProvider client={makeQueryClient()}>
            <NextIntlClientProvider locale={route.locale} messages={route.locale === 'el' ? el : en}>
                {await route.page(search)}
            </NextIntlClientProvider>
        </QueryClientProvider>,
        { onError: (error) => void errors.push(error) },
    );
    const html = await new Response(prelude).text();
    expect(errors).toEqual([]);
    return html;
}

const unescape = (html: string) => html.replaceAll('&amp;', '&').replaceAll('&#x27;', "'").replaceAll('&quot;', '"');
const text = (html: string) =>
    unescape(
        html
            .replace(/<(script|style)[\s\S]*?<\/\1>/g, '')
            .replace(/<!--.*?-->/g, '')
            .replace(/<[^>]+>/g, ' '),
    )
        .replace(/\s+/g, ' ')
        .trim();
const headings = (html: string) => [...html.matchAll(/<h1[\s\S]*?<\/h1>/g)].map(([heading]) => text(heading));

type Node = { '@type': string } & Record<string, unknown>;
const searchData = (html: string): Node[] =>
    [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(([, json]) => {
        const data = JSON.parse(json) as Node & { '@graph'?: Node[] };
        return data['@graph'] ?? [data];
    });
const types = (nodes: Node[]) => nodes.map((node) => node['@type']).sort();

function onProduction() {
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_ENV', '');
}

beforeEach(() => {
    configGet.mockReset().mockResolvedValue(SITE_CONFIG);
    themesGet.mockReset().mockResolvedValue([]);
});

afterEach(() => {
    vi.unstubAllEnvs();
});

describe.each(ALL)('$path', (route) => {
    it('has its one heading, its questions and no loose ends in the HTML', async () => {
        const html = await serverHtml(route);
        expect(headings(html)).toEqual([route.h1]);
        expect(html).toContain('id="faq"');
        expect(html.match(/<details/g)!.length).toBeGreaterThan(7);
        // No placeholder left to fill in, and no link that goes nowhere.
        expect(text(html)).not.toMatch(/[[\]{}]/);
        expect(html).not.toMatch(/href="#?"/);
        expect(html).not.toMatch(/alt=""/);
    });

    it('links its twin in the other language', async () => {
        expect(await serverHtml(route)).toMatch(new RegExp(`href="${route.twin}"[^>]*hrefLang="${route.locale === 'el' ? 'en' : 'el'}"`));
        const metadata = await route.metadata();
        expect(metadata.title).toBe(route.title);
        expect(metadata.alternates?.canonical).toBe(absoluteUrl(route.path));
        const [greek, english] = route.locale === 'el' ? [route.path, route.twin] : [route.twin, route.path];
        expect(metadata.alternates?.languages).toEqual({
            el: absoluteUrl(greek),
            en: absoluteUrl(english),
            'x-default': absoluteUrl(english),
        });
    });

    it('renders without the config, with no price anywhere', async () => {
        configGet.mockRejectedValue(new Error('down'));
        const html = await serverHtml(route);
        expect(headings(html)).toEqual([route.h1]);
        expect(html).toContain('id="faq"');
        expect(text(html)).not.toMatch(/€|\{/);
        expect(types(searchData(html))).not.toContain('Product');
    });
});

const WEDDING_THEME = { slug: 'elia', name: 'Ελιά', eventType: 'WEDDING', cardColor: '#fff', cardThumbUrl: null };

describe.each([
    ['everything there', async () => SITE_CONFIG, [WEDDING_THEME]],
    ['nothing on sale and no designs', async () => ({ ...SITE_CONFIG, planTiers: [] }), []],
    ['a backend that is down', () => Promise.reject(new Error('down')), []],
])('the links between the pages, with %s', (_, config, themes) => {
    it('land on a page and a section that are there, in the same language', async () => {
        configGet.mockImplementation(config);
        themesGet.mockResolvedValue(themes);
        const pages = new Map<string, string>();
        for (const route of ALL) pages.set(route.path, await serverHtml(route));
        const idsOf = (path: string) => [...pages.get(path)!.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);

        for (const { path, locale, twin } of ALL) {
            const ids = idsOf(path);
            expect(
                ids.filter((id, index) => ids.indexOf(id) !== index),
                path,
            ).toEqual([]);

            const hrefs = [...pages.get(path)!.matchAll(/<a [^>]*?href="([^"]+)"/g)].map(([, href]) => unescape(href));
            for (const href of hrefs) {
                const url = new URL(href, `https://site${path}`);
                if (url.host !== 'site') continue;
                if (pages.has(url.pathname)) {
                    if (url.hash) expect(idsOf(url.pathname), `${path} → ${href}`).toContain(url.hash.slice(1));
                    // Only the language switch changes language.
                    if (url.pathname !== twin) expect(url.pathname.startsWith('/el'), `${path} → ${href}`).toBe(locale === 'el');
                } else expect(url.hash, `${path} → ${href}`).toBe('');
                const product = url.searchParams.get('product');
                if (url.pathname === '/events/new' && product) expect(SITE_PRODUCTS).toContain(product);
            }
        }
    });
});

describe.each(ALL)('$path with ?type=birthday', (route) => {
    const birthday = { type: 'birthday' };

    it('shows the prices of birthdays, and takes them along', async () => {
        configGet.mockResolvedValue(SITE_CONFIG_WITH_BIRTHDAYS);
        const html = await serverHtml(route, birthday);
        expect(text(html)).toMatch(/29[.,]99/);
        // Not one of a wedding's.
        expect(text(html)).not.toMatch(/(?<![\d.,])(75|89|59|49|139)(?![\d.,])€|€(75|89|59|49|139)(?![\d.,])/);
        const create = [...html.matchAll(/href="(\/events\/new[^"]*)"/g)].map(([, href]) => new URL(unescape(href), 'https://site'));
        expect(create.length).toBeGreaterThan(0);
        for (const { searchParams } of create) expect(searchParams.get('type')).toBe('birthday');
        expect(html).toContain(`href="${route.twin}?type=birthday"`);
    });

    it('tells search what the plain page tells it', async () => {
        configGet.mockResolvedValue(SITE_CONFIG_WITH_BIRTHDAYS);
        expect(searchData(await serverHtml(route, birthday))).toEqual(searchData(await serverHtml(route)));
    });

    it('opens on weddings for a type that is not on sale', async () => {
        configGet.mockResolvedValue(SITE_CONFIG_WITH_BIRTHDAYS);
        expect(text(await serverHtml(route, { type: 'graduation' }))).toBe(text(await serverHtml(route)));
    });
});

describe('the home pages', () => {
    it.each(HOMES)('$path tells search who StoryWall is, and its questions', async (route) => {
        const nodes = searchData(await serverHtml(route));
        expect(types(nodes)).toEqual(['FAQPage', 'Organization', 'SoftwareApplication', 'WebSite']);
        expect(nodes.find((node) => node['@type'] === 'SoftwareApplication')!.description).toBe((await route.metadata()).description);
    });

    it.each(HOMES)('$path still opens at the packages from an old #pricing link', async (route) => {
        const html = await serverHtml(route);
        expect(html).toMatch(/id="pricing"[^>]*>\s*<section[^>]*id="paketa"/);
    });

    it.each(HOMES)('$path stays the old one on production until launch', async (route) => {
        onProduction();
        expect(headings(await serverHtml(route))).toEqual(['Old home']);
        const copy = (route.locale === 'el' ? el : en).LandingPage.meta;
        expect((await route.metadata()).title).toBe(copy.title);
    });
});

describe('the product pages', () => {
    it.each(PRODUCTS)('$path has a breadcrumb, its questions and its price for search', async (route) => {
        const nodes = searchData(await serverHtml(route));
        expect(types(nodes)).toEqual(['BreadcrumbList', 'FAQPage', 'Organization', 'Product', 'WebPage']);
        const crumbs = nodes.find((node) => node['@type'] === 'BreadcrumbList')!.itemListElement as { name: string; item: string }[];
        expect(crumbs.map(({ name, item }) => [name, item])).toEqual([
            [route.locale === 'el' ? 'Αρχική' : 'Home', absoluteUrl(route.locale === 'el' ? '/el' : '/')],
            [route.crumb, absoluteUrl(route.path)],
        ]);
        expect(nodes.find((node) => node['@type'] === 'Product')!.offers).toMatchObject({
            '@type': 'Offer',
            price: route.price,
            priceCurrency: 'EUR',
        });
    });

    it.each(PRODUCTS)('$path is not there on production until launch', async (route) => {
        onProduction();
        await expect(Promise.resolve().then(() => route.page())).rejects.toThrow('NEXT_NOT_FOUND');
        expect(await route.metadata()).toEqual({});
        expect(configGet).not.toHaveBeenCalled();
    });

    it.each([
        ['ilektroniko-prosklitirio', GreekInvitation, greekInvitationMetadata],
        ['social-feed', GreekSocialFeed, greekSocialFeedMetadata],
        ['qr-photo-upload', GreekQr, greekQrMetadata],
    ] as const)('%s lives only under /el', async (_, page, metadata) => {
        const visit = { params: Promise.resolve({ slug: 'weddings' }), ...asked() };
        await expect(page(visit)).rejects.toThrow('NEXT_NOT_FOUND');
        expect(await metadata(visit)).toEqual({});
    });

    it('sends /en/social-feed to the English page', async () => {
        await expect(GreekSocialFeed({ params: Promise.resolve({ slug: 'en' }), ...asked() })).rejects.toThrow('REDIRECT /social-feed');
    });

    it('quotes the invitation price in its questions', async () => {
        const [greek, english] = PRODUCTS;
        expect(text(await serverHtml(greek))).toContain('75€. Το φτιάχνεις');
        expect(text(await serverHtml(english))).toContain('€75. You design');
    });

    it('answers the price question without a price when there is none', async () => {
        configGet.mockResolvedValue({ ...SITE_CONFIG, planTiers: [] });
        const html = await serverHtml(PRODUCTS[1]);
        expect(text(html)).toContain('Can I try it first? + You design and preview');
        expect(types(searchData(html))).not.toContain('Product');
    });
});
