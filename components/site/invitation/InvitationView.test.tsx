import { NextIntlClientProvider, useTranslations } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { InvitationView } from '@/components/site/invitation/InvitationView';
import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto } from '@/lib/api/types';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { invitationExtras, marqueeItems } from '@/lib/site/invitationPage';
import { siteProductLinks } from '@/lib/site/links';
import { sitePrices } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';
import el from '@/messages/el.json';
import en from '@/messages/en.json';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

type Setup = { config?: AppConfigResponseDto | null; locale?: Locale; themes?: InvitationThemeCardDto[] };

function View({ config, locale, themes }: Required<Setup>) {
    const t = useTranslations('SiteInvitation');
    const prices = sitePrices(config, locale);
    const hrefs = Object.fromEntries(siteProductLinks(locale).map(({ href, key }) => [key, href]));
    return (
        <InvitationView
            extras={invitationExtras(prices, { qr: null, wishbook: null }, hrefs)}
            locale={locale}
            marquee={marqueeItems(locale, ['WEDDING'])}
            prices={prices}
            t={t}
            themes={themes}
            tryDesigns={tryDesigns(config, locale)}
        />
    );
}

function page({ config = SITE_CONFIG, locale = 'el', themes = STORY_WEDDING_THEMES }: Setup = {}) {
    const html = renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <LandingMotionProvider>
                <View config={config} locale={locale} themes={themes} />
            </LandingMotionProvider>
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
        expect(showcase.textContent).toContain('από 75€');
    });

    it('keeps the box and leaves out every price and the package without a config', () => {
        const root = page({ config: null });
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
