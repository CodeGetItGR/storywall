import { NextIntlClientProvider } from 'next-intl';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { HomeSections } from '@/components/site/home/HomeSections';
import { TestSiteSelection } from '@/components/site/shared/__fixtures__/TestSiteSelection';
import { getForBusinessPath } from '@/i18n/publicLocale';
import type { AppConfigResponseDto, AppLandingReviewDto } from '@/lib/api/types';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { SITE_CONFIG, SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import { siteHeaderLinks } from '@/lib/site/links';
import { siteReviews } from '@/lib/site/reviews';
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
const ONLY_APART = { ...SITE_CONFIG, planTiers: SITE_CONFIG.planTiers.filter(({ product }) => product !== 'ALL') };

const ONLY_QR = { ...SITE_CONFIG, planTiers: SITE_CONFIG.planTiers.filter(({ product }) => product === 'QR') };

type Options = {
    locale?: 'el' | 'en';
    config?: AppConfigResponseDto;
    eventType?: string;
    reviews?: AppLandingReviewDto[];
    themes?: InvitationThemeCardDto[];
};

// The HTML the server sends, as a page.
function mount({ locale = 'el', config = SITE_CONFIG, eventType, reviews = [], themes = [THEME] }: Options = {}) {
    const page = document.createElement('div');
    page.innerHTML = renderToString(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en} timeZone="Europe/Athens">
            <TestSiteSelection config={config} eventType={eventType}>
                <LandingMotionProvider>
                    <HomeSections
                        reviews={siteReviews({ ...config, landingReviews: reviews }, locale)}
                        themes={themes}
                        tryDesigns={tryDesigns(config, locale)}
                    />
                </LandingMotionProvider>
            </TestSiteSelection>
        </NextIntlClientProvider>,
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
        ['one product alone', { config: ONLY_QR }],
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

    it('follows the event type from the first price to the last link', () => {
        const page = mount({ config: SITE_CONFIG_WITH_BIRTHDAYS, eventType: 'birthday' });
        const combo = sectionText(page, 'combo');
        expect(combo).toContain('από 63,99€');
        expect(combo).toContain('74,98€');
        expect(combo).toContain('Εξοικονομείς 10,99€');
        // The showcase has a wedding's design, at a wedding's price.
        page.querySelector('#sxedia')!.remove();
        expect(page.textContent).not.toMatch(/139€|75€/);
        const create = hrefs(page).filter((href) => href!.startsWith('/events/new'));
        expect(create.length).toBeGreaterThan(6);
        for (const href of create) expect(href).toContain('type=birthday');
        expect(hrefs(page)).toContain('/el/social-feed?type=birthday');
    });

    it('talks only about the products the event type sells', () => {
        const page = mount({ config: ONLY_QR });
        const products = hrefs(page).flatMap((href) => new URL(href!, 'http://x').searchParams.get('product') ?? []);
        expect(new Set(products)).toEqual(new Set(['QR']));
        expect(page.querySelector('#combo')).toBeNull();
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
