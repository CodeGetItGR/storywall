import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { TestSiteSelection } from '@/components/site/shared/__fixtures__/TestSiteSelection';
import { SitePlans } from '@/components/site/shared/SitePlans';
import type { Locale } from '@/i18n/config';
import type { AppConfigResponseDto } from '@/lib/api/types';
import { SITE_CONFIG, SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

type Setup = { config?: AppConfigResponseDto; eventType?: string; locale?: Locale };

function mount({ config = SITE_CONFIG_WITH_BIRTHDAYS, eventType, locale = 'el' }: Setup = {}) {
    return render(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <TestSiteSelection config={config} eventType={eventType}>
                <SitePlans size="home" />
            </TestSiteSelection>
        </NextIntlClientProvider>,
    );
}

const selling = (...products: string[]) => ({
    ...SITE_CONFIG,
    planTiers: SITE_CONFIG.planTiers.filter(({ product }) => products.includes(product ?? '')),
});
const card = (name: string) => screen.getByRole('heading', { level: 3, name }).closest('article') as HTMLElement;

afterEach(cleanup);

describe('SitePlans', () => {
    it('opens the create screen with the product of each card and the event type', () => {
        mount({ eventType: 'birthday' });
        const links = screen.getAllByRole('link').map((link) => new URL(link.getAttribute('href') as string, 'http://x'));
        expect(links.map((url) => url.pathname)).toEqual(Array(5).fill('/events/new'));
        expect(links.map((url) => url.searchParams.get('product'))).toEqual(['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'ALL']);
        expect(new Set(links.map((url) => url.searchParams.get('type')))).toEqual(new Set(['birthday']));
    });

    it("shows each event type's own prices, weddings first", () => {
        mount();
        expect(within(card('ΠΡΟΣΚΛΗΤΗΡΙΟ')).getByText('75€')).toBeInTheDocument();
        cleanup();
        mount({ eventType: 'birthday' });
        expect(within(card('ΠΡΟΣΚΛΗΤΗΡΙΟ')).getByText('29,99€')).toBeInTheDocument();
        expect(within(card('QR PHOTO UPLOAD')).getByText('14,99€')).toBeInTheDocument();
    });

    it('says "from" only where the price goes up with the guests', () => {
        mount({ eventType: 'birthday', locale: 'en' });
        expect(within(card('INVITATION')).queryByText('from')).toBeNull();
        expect(within(card('SOCIAL FEED')).getByText('from')).toBeInTheDocument();
        expect(within(card('ALL FOUR TOGETHER')).getByText('from')).toBeInTheDocument();
    });

    it('says what Social Feed brings with it, and about how much the QR album holds', () => {
        mount({ eventType: 'birthday' });
        expect(within(card('SOCIAL FEED')).getByText('Μαζί QR Photo Upload και ευχολόγιο')).toBeInTheDocument();
        expect(within(card('QR PHOTO UPLOAD')).getByText('Περίπου 2.680 φωτογραφίες και 51 βίντεο')).toBeInTheDocument();
        cleanup();
        mount({ locale: 'en' });
        expect(within(card('QR PHOTO UPLOAD')).getByText('About 17,920 photos and 341 videos')).toBeInTheDocument();
    });

    it('strikes the separate price only when there is one', () => {
        const { container } = mount();
        expect(container.querySelector('s')).toHaveTextContent('164€');
        expect(screen.getByText('Η καλύτερη τιμή')).toBeInTheDocument();
        cleanup();
        const { container: plain } = mount({ config: selling('INVITATION', 'ALL') });
        expect(plain.querySelector('s')).toBeNull();
        expect(screen.queryByText('Η καλύτερη τιμή')).toBeNull();
    });

    it('has no card for a product that is not on sale', () => {
        mount({ config: selling('QR') });
        expect(screen.getAllByRole('article')).toHaveLength(1);
        expect(card('QR PHOTO UPLOAD')).toBeInTheDocument();
    });

    it('is left out when nothing is on sale', () => {
        expect(mount({ config: selling() }).container).toBeEmptyDOMElement();
    });
});
