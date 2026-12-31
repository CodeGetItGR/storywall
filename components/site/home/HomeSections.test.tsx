import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HomeSections } from '@/components/site/home/HomeSections';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { appConfigKeys } from '@/hooks/useAppConfig';
import { getForBusinessPath } from '@/i18n/publicLocale';
import type { AppConfigResponseDto, AppLandingReviewDto } from '@/lib/api/types';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { landingReviewsFor } from '@/lib/reviews';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { siteHeaderLinks } from '@/lib/site/links';
import { sitePackages } from '@/lib/site/packages';
import { sitePrices } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';
import el from '@/messages/el.json';
import en from '@/messages/en.json';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

const THEME: InvitationThemeCardDto = { slug: 'elia', name: 'Ελιά', eventType: 'WEDDING', cardColor: '#fff', cardThumbUrl: '/images/venue.png' };
const REVIEW: AppLandingReviewDto = {
    id: '1',
    stars: 4,
    comment: 'Το αγάπησαν όλοι.',
    firstName: 'Μαρία',
    role: 'HOST',
    eventType: 'WEDDING',
    locale: 'el',
};
const NOTHING_ON_SALE = { ...SITE_CONFIG, planTiers: [] };
const ONLY_APART = { ...SITE_CONFIG, planTiers: SITE_CONFIG.planTiers.filter(({ code }) => code !== 'ALL') };

type Options = { locale?: 'el' | 'en'; config?: AppConfigResponseDto; reviews?: AppLandingReviewDto[]; themes?: InvitationThemeCardDto[] };

// The HTML the server sends, as a page.
function mount({ locale = 'el', config = SITE_CONFIG, reviews = [], themes = [THEME] }: Options = {}) {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    client.setQueryData(appConfigKeys.all, { ...config, translations: { eventTypes: {} } });
    const prices = sitePrices(config, locale);
    const page = document.createElement('div');
    page.innerHTML = renderToString(
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en} timeZone="Europe/Athens">
                <LandingMotionProvider>
                    <HomeSections
                        packages={sitePackages(config, locale)}
                        plans={<SitePlans prices={prices} size="home" />}
                        prices={prices}
                        reviews={landingReviewsFor(reviews, locale)}
                        themes={themes}
                        tryDesigns={tryDesigns(config, locale)}
                    />
                </LandingMotionProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
    // Search data, not words on the page.
    page.querySelectorAll('script').forEach((script) => script.remove());
    return page;
}

const hrefs = (page: HTMLElement) => [...page.querySelectorAll('a')].map((link) => link.getAttribute('href'));
const sectionText = (page: HTMLElement, id: string) => page.querySelector(`#${id}`)!.textContent!;

afterEach(() => vi.unstubAllEnvs());

describe('HomeSections', () => {
    it.each([
        ['everything there', {}],
        ['no designs', { themes: [] }],
        ['nothing on sale', { config: NOTHING_ON_SALE }],
        ['no plan with all four', { config: ONLY_APART }],
    ] as const)('has one place for every link of the header and of the page: %s', (_, options) => {
        const page = mount(options as Options);
        const ids = [...page.querySelectorAll('[id]')].map(({ id }) => id);
        expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
        const anchors = [
            ...siteHeaderLinks('home', 'el', '#paketa').map(({ href }) => href!),
            ...hrefs(page).filter((href) => href!.startsWith('#')),
        ];
        for (const anchor of anchors) expect(ids).toContain(anchor!.slice(1));
    });

    it.each(['el', 'en'] as const)('has every text: %s', (locale) => {
        const page = mount({ locale });
        expect(page.innerHTML).not.toMatch(/Site(Home|Shared|Common)\w*\.\w/);
    });

    it('goes on in the order of the headings', () => {
        const levels = [...mount().querySelectorAll('h1,h2,h3,h4')].map(({ tagName }) => Number(tagName[1]));
        expect(levels.filter((level) => level === 1)).toHaveLength(1);
        levels.slice(1).forEach((level, index) => expect(level - levels[index]).toBeLessThanOrEqual(1));
    });

    it('shows the prices on sale and what the four together save', () => {
        const page = mount();
        const combo = sectionText(page, 'combo');
        expect(combo).toContain('139€');
        expect(combo).toContain('164€');
        expect(combo).toContain('Εξοικονομείς 25€');
    });

    it('shows no price while nothing is on sale', () => {
        expect(mount({ config: NOTHING_ON_SALE }).textContent).not.toMatch(/€|\{/);
    });

    it('offers all four together only when a plan sells them', () => {
        expect(mount().querySelector('#combo')).not.toBeNull();
        const page = mount({ config: ONLY_APART });
        expect(page.querySelector('#combo')).toBeNull();
        expect(hrefs(page).filter((href) => href!.includes('product=ALL'))).toEqual([]);
        // Nor without any price, which is also how the page looks when the server doesn't answer.
        const unpriced = mount({ config: NOTHING_ON_SALE });
        expect(unpriced.querySelector('#combo')).toBeNull();
        expect(hrefs(unpriced).filter((href) => href!.includes('product=ALL') || href!.includes('#combo'))).toEqual([]);
    });

    it('shows reviews only when there are three in the language', () => {
        expect(mount({ reviews: [REVIEW, { ...REVIEW, id: '2' }] }).querySelector('#reviews')).toBeNull();
        const page = mount({ reviews: ['1', '2', '3'].map((id) => ({ ...REVIEW, id })) });
        expect(page.querySelectorAll('#reviews figure')).toHaveLength(3);
        expect(sectionText(page, 'reviews')).toContain('«Το αγάπησαν όλοι.»');
        expect(page.querySelector('#reviews [role=img]')!.getAttribute('aria-label')).toBe('4 στα 5 αστέρια');
    });

    it('links to the product pages and the business page only where they are live', () => {
        const here = hrefs(mount());
        expect(here).toContain('/el/social-feed');
        expect(here).toContain(getForBusinessPath('el'));
        vi.stubEnv('VERCEL_ENV', 'production');
        vi.stubEnv('NEXT_PUBLIC_APP_ENV', '');
        const live = hrefs(mount());
        expect(live).not.toContain('/el/social-feed');
        expect(live).not.toContain(getForBusinessPath('el'));
        expect(live.filter((href) => href!.startsWith(`${getForBusinessPath('el')}/`))).toHaveLength(7);
    });

    // Decoration is drawn as a background.
    it('names every picture', () => {
        for (const image of mount().querySelectorAll('img')) expect(image.getAttribute('alt')).toBeTruthy();
    });
});
