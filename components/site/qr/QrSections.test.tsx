// @vitest-environment node
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { prerender } from 'react-dom/static';
import { describe, expect, it, vi } from 'vitest';

import { QrClosing } from '@/components/site/qr/QrClosing';
import { QrCollection } from '@/components/site/qr/QrCollection';
import { QrCompare } from '@/components/site/qr/QrCompare';
import { QrDay } from '@/components/site/qr/QrDay';
import { QrEvents } from '@/components/site/qr/QrEvents';
import { QrHero } from '@/components/site/qr/QrHero';
import { QrTry } from '@/components/site/qr/QrTry';
import { appConfigKeys } from '@/hooks/useAppConfig';
import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto } from '@/lib/api/types';
import { makeQueryClient } from '@/lib/queryClient';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import el from '@/messages/el.json';
import en from '@/messages/en.json';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

vi.mock('next-intl/server', () => import('@/components/occasions/wedding/__fixtures__/intlServerMock'));

async function html(section: ReactNode, locale: Locale, config: AppConfigResponseDto | null = null) {
    const queryClient = makeQueryClient();
    if (config) queryClient.setQueryData(appConfigKeys.all, config);
    const { prelude } = await prerender(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <QueryClientProvider client={queryClient}>
                <LandingMotionProvider>{section}</LandingMotionProvider>
            </QueryClientProvider>
        </NextIntlClientProvider>,
    );
    return new Response(prelude).text();
}

const hrefs = (page: string) => [...page.matchAll(/<a [^>]*href="([^"]+)"/g)].map(([, href]) => href);

describe('QR photos page sections', () => {
    it('links an event to its page only when that page is open', async () => {
        const page = await html(<QrEvents live={['WEDDING']} locale="el" />, 'el');
        expect(hrefs(page)).toEqual(['/el/gamos']);
        expect(page).toContain('Gender Reveal');
    });

    it('shows every event without a link when no page is open', async () => {
        const page = await html(<QrEvents live={[]} locale="en" />, 'en');
        expect(hrefs(page)).toEqual([]);
        expect(page).toContain('Weddings');
    });

    it('sends the hero to the demo, the card designs and the open event pages', async () => {
        const page = await html(<QrHero live={['BAPTISM']} locale="en" />, 'en');
        expect(hrefs(page)).toEqual(['/demo/wedding/feed', '#kartes', '/baptisms']);
    });

    it('has both days in the HTML, with only the wedding tab picked', async () => {
        const page = await html(<QrDay locale="el" />, 'el');
        expect(page.match(/role="tabpanel"/g)).toHaveLength(2);
        expect(page.match(/aria-selected="true"/g)).toHaveLength(1);
        for (const { title } of [...el.SiteQr.day.steps.WEDDING, ...el.SiteQr.day.steps.BAPTISM]) expect(page).toContain(title);
    });

    it('sends the closing to the plans only while there are some', async () => {
        const closing = <QrClosing locale="en" />;
        expect(hrefs(await html(closing, 'en', SITE_CONFIG))).toEqual(['/demo/wedding/feed', '#paketa']);
        expect(hrefs(await html(closing, 'en', { ...SITE_CONFIG, planTiers: [] }))).toEqual(['/demo/wedding/feed']);
        expect(hrefs(await html(closing, 'en'))).toEqual(['/demo/wedding/feed']);
    });

    // A CSS background loads at once wherever it is on the page.
    it('loads the guests\' photos below the first screen lazily', async () => {
        const page = (await html(<QrCollection locale="en" />, 'en')) + (await html(<QrTry locale="en" />, 'en'));
        expect(page.match(/url\([^)]*\/(guest|album)-/g)).toBeNull();
        expect(page.match(/<img (?![^>]*loading="lazy")[^>]*>/g)).toBeNull();
    });

    it('reads yes and no aloud in the comparison', async () => {
        const page = await html(<QrCompare locale="en" />, 'en');
        expect(page.match(/>Yes</g)).toHaveLength(9);
        expect(page.match(/>No</g)).toHaveLength(3);
        expect(page).toContain('In packages with a guest book');
    });
});
