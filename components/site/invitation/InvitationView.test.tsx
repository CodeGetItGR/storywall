import { NextIntlClientProvider, useTranslations } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { InvitationView } from '@/components/site/invitation/InvitationView';
import { TestSiteSelection } from '@/components/site/shared/__fixtures__/TestSiteSelection';
import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto } from '@/lib/api/types';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { SITE_CONFIG, SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import { openingSale } from '@/lib/site/eventType';
import { marqueeItems } from '@/lib/site/invitationPage';
import { siteProductLinks } from '@/lib/site/links';
import { sitePrices, siteSales } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';
import el from '@/messages/el.json';
import en from '@/messages/en.json';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

type Setup = { config?: AppConfigResponseDto; eventType?: string | null; locale?: Locale; themes?: InvitationThemeCardDto[] };
const NOTHING_ON_SALE = { ...SITE_CONFIG, planTiers: [] };

function View({ config, locale, themes }: Omit<Required<Setup>, 'eventType'>) {
    const t = useTranslations('SiteInvitation');
    const { products } = sitePrices(openingSale(siteSales(config)), locale);
    const hrefs = Object.fromEntries(siteProductLinks(locale).map(({ href, key }) => [key, href]));
    return (
        <InvitationView
            hrefs={hrefs}
            locale={locale}
            marquee={marqueeItems(locale, ['WEDDING'])}
            openingPrice={products.INVITATION ?? null}
            t={t}
            themes={themes}
            tryDesigns={tryDesigns(config, locale)}
        />
    );
}

function page({ config = SITE_CONFIG, eventType = null, locale = 'el', themes = STORY_WEDDING_THEMES }: Setup = {}) {
    const html = renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <TestSiteSelection config={config} eventType={eventType}>
                <LandingMotionProvider>
                    <View config={config} locale={locale} themes={themes} />
                </LandingMotionProvider>
            </TestSiteSelection>
        </NextIntlClientProvider>,
    );
    const root = document.createElement('div');
    root.innerHTML = html;
    return root;
}

const hrefs = (root: Element) => [...root.querySelectorAll('a')].map((link) => link.getAttribute('href')!);
const byText = (root: Element, words: string) => [...root.querySelectorAll('a')].find((link) => link.textContent!.includes(words));

describe('the invitation page', () => {
    it.each(['el', 'en'] as const)('has one h1 and never skips a heading level (%s)', (locale) => {
        const levels = [...page({ locale }).querySelectorAll('h1,h2,h3,h4,h5,h6')].map(({ tagName }) => Number(tagName[1]));
        expect(levels.filter((level) => level === 1)).toHaveLength(1);
        expect(levels[0]).toBe(1);
        levels.slice(1).forEach((level, index) => expect(level - levels[index]).toBeLessThanOrEqual(1));
    });

    it('opens every link inside the page at a part that exists', () => {
        const root = page();
        const inPage = hrefs(root).filter((href) => href.startsWith('#'));
        expect(inPage.length).toBeGreaterThanOrEqual(3);
        inPage.forEach((href) => expect(root.querySelector(href)).not.toBeNull());
    });

    it('starts an invitation from its own buttons, and the package from the package', () => {
        const root = page();
        const create = [...root.querySelectorAll('a[href*="INVITATION"]')];
        expect(create).toHaveLength(4);
        expect(byText(root, el.SiteInvitation.extras.bundle.get)!.getAttribute('href')).toContain('ALL');
    });

    it('shows the price in the hero and in the box', () => {
        const root = page();
        expect(root.querySelector('section')!.textContent).toContain('75€');
        expect(root.querySelector('#times')!.textContent).toContain('75€');
        expect(root.querySelector('#premium')!.textContent).toContain('139€');
    });

    it('tries the design on screen from the showcase, at the price of its event type', () => {
        const showcase = page().querySelector('#sxedia')!;
        const link = showcase.querySelector('a[rel="nofollow"]')!;
        expect(link.getAttribute('href')).toBe(`/try?design=${STORY_WEDDING_THEMES[0].slug}&lang=el`);
        expect(showcase.textContent).toContain('75€');
    });

    it('shows one event type everywhere, and keeps the opening one in the search data', () => {
        const root = page({ config: SITE_CONFIG_WITH_BIRTHDAYS, eventType: 'birthday' });
        expect(root.querySelector('section')!.textContent).toContain('29,99€');
        expect(root.querySelector('#times')!.textContent).toContain('29,99€');
        expect(root.querySelector('#faq')!.textContent).toContain('29,99€. Το φτιάχνεις');
        const extras = root.querySelector('#premium')!;
        expect([...extras.querySelectorAll('article')].map((card) => card.textContent!.match(/(από )?\+[\d,]+€/)?.[0])).toEqual([
            'από +34€',
            '+10€',
            '+15€',
        ]);
        expect(extras.textContent).toContain('63,99€');
        root.querySelectorAll('a[href^="/events/new"]').forEach((link) => expect(link.getAttribute('href')).toContain('type=birthday'));
        expect(root.querySelector('#faq script')!.textContent).toContain('75€. Το φτιάχνεις');
    });

    it('offers only the extras the event type sells', () => {
        const planTiers = SITE_CONFIG.planTiers.filter(({ product }) => product === 'INVITATION' || product === 'QR');
        const extras = page({ config: { ...SITE_CONFIG, planTiers } }).querySelector('#premium')!;
        expect(extras.querySelectorAll('article')).toHaveLength(1);
        expect(extras.textContent).not.toContain(el.SiteInvitation.extras.bundle.heading);
    });

    it('keeps the box and leaves out every price and the package while nothing is on sale', () => {
        const root = page({ config: NOTHING_ON_SALE });
        expect(root.textContent).not.toContain('€');
        expect(root.querySelector('#times a')).not.toBeNull();
        expect(byText(root, el.SiteInvitation.extras.bundle.get)).toBeUndefined();
        expect(root.querySelector('section')!.textContent).toContain(el.SiteInvitation.hero.free);
        expect(root.querySelector('section')!.textContent).not.toContain('·');
    });

    it('offers the designs only when it shows some, and still fills the strip', () => {
        const without = page({ themes: [] });
        expect(byText(without, el.SiteInvitation.closing.designs)).toBeUndefined();
        expect(without.querySelector('#sxedia')).toBeNull();
        expect(byText(page(), el.SiteInvitation.closing.designs)!.getAttribute('href')).toBe('#sxedia');
        const strip = [...without.querySelectorAll('h3')].find((h) => h.textContent === el.SiteInvitation.features.style.title)!.closest('article')!;
        expect(strip.querySelectorAll('img').length).toBeGreaterThan(8);
    });

    it('opens the pages of the extras that have one', () => {
        const extras = page().querySelector('#premium')!;
        expect(hrefs(extras)).toContain('/el/social-feed');
        expect(hrefs(extras)).toContain('/el/qr-photo-upload');
        expect([...extras.querySelectorAll('article')].at(-1)!.querySelector('a')).toBeNull();
    });

    it('describes every picture, and hides copies from the keyboard', () => {
        const root = page();
        root.querySelectorAll('img').forEach((img) => expect(img.getAttribute('alt')).toBeTruthy());
        root.querySelectorAll('[aria-hidden="true"] a').forEach((link) => expect(link.getAttribute('tabindex')).toBe('-1'));
    });
});
