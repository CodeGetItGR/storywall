import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SocialFeedSections } from '@/components/site/socialFeed/SocialFeedSections';
import { appConfigKeys } from '@/hooks/useAppConfig';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import type { SitePackages } from '@/lib/site/packages';
import { socialFeedLinks } from '@/lib/site/socialFeed/links';
import el from '@/messages/el.json';
import en from '@/messages/en.json';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

vi.mock('next/font/google', () => ({ Mynerve: () => ({ className: 'hand-font' }) }));

const ALL_LIVE: EventTypeConvention[] = ['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY'];

function renderPage(live: EventTypeConvention[], locale: Locale = 'el', packages: SitePackages = 'shown') {
    const queryClient = new QueryClient();
    queryClient.setQueryData(appConfigKeys.all, SITE_CONFIG);
    return render(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <QueryClientProvider client={queryClient}>
                <LandingMotionProvider>
                    <SocialFeedSections links={socialFeedLinks(locale, { hasDesigns: true, live, packages })} plans={null} />
                </LandingMotionProvider>
            </QueryClientProvider>
        </NextIntlClientProvider>,
    );
}
const hrefs = (container: HTMLElement) => [...container.querySelectorAll('a')].map((link) => link.getAttribute('href'));

beforeEach(() => {
    // A visitor who asked for less movement: nothing plays.
    vi.stubGlobal('matchMedia', (media: string) => ({ matches: media.includes('reduce'), media, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal(
        'IntersectionObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
});

afterEach(cleanup);

describe('SocialFeedSections', () => {
    it('shows a tab for each kind of event, without a corporate one', () => {
        renderPage(ALL_LIVE);
        expect(screen.getAllByRole('radio').map((tab) => tab.getAttribute('value'))).toEqual(['baptism', 'party', 'genderReveal', 'wedding']);
        expect(document.body.textContent).not.toMatch(/εταιρικ|corporate/i);
    });

    it('shows the feed of the event that is picked', () => {
        renderPage(ALL_LIVE);
        const party = screen.getAllByRole('radio')[1] as HTMLInputElement;
        fireEvent.click(party);
        expect(party.checked).toBe(true);
    });

    it('links an event page only when it is open', () => {
        const none = hrefs(renderPage([]).container);
        expect(none).not.toContain('/el/gamos');
        const { container } = renderPage(['WEDDING']);
        const wedding = socialFeedLinks('el', { hasDesigns: true, live: ['WEDDING'], packages: 'shown' }).occasions.WEDDING;
        expect(wedding).toBeTruthy();
        expect(hrefs(container)).toContain(wedding);
        expect(none).not.toContain(wedding);
    });

    it.each(['el', 'en'] as const)('goes to the demo at both ends, and nowhere empty (%s)', (locale) => {
        const { container } = renderPage(ALL_LIVE, locale);
        const all = hrefs(container);
        expect(all.filter((href) => href === '/demo/wedding/feed')).toHaveLength(2);
        expect(all.every((href) => href && href !== '#')).toBe(true);
        expect(all).toContain('#paketa');
    });

    it('leaves the packages button out while nothing is on sale', () => {
        const { container } = renderPage(ALL_LIVE, 'el', 'none');
        expect(hrefs(container).filter((href) => href!.endsWith('#paketa'))).toEqual([]);
    });

    it('keeps the headings in order and names every picture', () => {
        const { container } = renderPage(ALL_LIVE);
        const levels = [...container.querySelectorAll('h1,h2,h3,h4')].map((heading) => Number(heading.tagName[1]));
        expect(levels[0]).toBe(1);
        expect(levels.filter((level) => level === 1)).toHaveLength(1);
        levels.reduce((before, level) => {
            expect(level - before).toBeLessThanOrEqual(1);
            return level;
        });
        expect([...container.querySelectorAll('img')].filter((image) => !image.getAttribute('alt')?.trim())).toEqual([]);
    });

    it('repeats the strip only for the eye', () => {
        renderPage(ALL_LIVE);
        const strip = screen.getByRole('group', { name: el.SiteSocialFeed.hero.strip.label });
        expect(within(strip).getAllByRole('list')).toHaveLength(1);
        expect(strip.querySelectorAll('[aria-hidden] a:not([tabindex="-1"])')).toHaveLength(0);
    });
});
