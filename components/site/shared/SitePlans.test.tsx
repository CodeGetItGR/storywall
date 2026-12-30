import { cleanup, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it } from 'vitest';

import { SitePlans } from '@/components/site/shared/SitePlans';
import type { Locale } from '@/i18n/config';
import type { SitePrice, SitePrices } from '@/lib/site/prices';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const price = (label: string, from = true): SitePrice => ({ amountMinor: 1, currency: 'EUR', label, from });

const ALL_PRICES: SitePrices = {
    products: {
        INVITATION: price('75€'),
        FEED: price('89€'),
        QR: price('59€'),
        WISHBOOK: price('49€', false),
        QR_WISHBOOK: price('99€'),
        ALL: price('139€', false),
    },
    bundle: { now: price('139€', false), before: '164€', saving: '25€', feedUpgrade: '64€' },
};

function mount(prices: SitePrices, locale: Locale = 'el') {
    return render(
        <NextIntlClientProvider locale={locale} messages={locale === 'el' ? el : en}>
            <SitePlans prices={prices} size="home" />
        </NextIntlClientProvider>,
    );
}

const card = (name: string) => screen.getByRole('heading', { level: 3, name }).closest('article') as HTMLElement;

afterEach(cleanup);

describe('SitePlans', () => {
    it('opens the create screen with the product of each card', () => {
        mount(ALL_PRICES);
        const products = screen.getAllByRole('link').map((link) => new URL(link.getAttribute('href') as string, 'http://x'));
        expect(products.map((url) => url.pathname)).toEqual(Array(5).fill('/events/new'));
        expect(products.map((url) => url.searchParams.get('product'))).toEqual(['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'ALL']);
    });

    it('says "from" only while prices differ', () => {
        mount(ALL_PRICES, 'en');
        expect(within(card('INVITATION')).getByText('from')).toBeInTheDocument();
        expect(within(card('GUEST BOOK')).queryByText('from')).toBeNull();
        expect(within(card('ALL FOUR TOGETHER')).queryByText('from')).toBeNull();
    });

    it('strikes the separate price only when there is one', () => {
        const { container, unmount } = mount(ALL_PRICES);
        expect(container.querySelector('s')).toHaveTextContent('164€');
        expect(screen.getByText('Η καλύτερη τιμή')).toBeInTheDocument();
        unmount();
        const { container: plain } = mount({ ...ALL_PRICES, bundle: { ...ALL_PRICES.bundle!, before: null } });
        expect(plain.querySelector('s')).toBeNull();
        expect(screen.queryByText('Η καλύτερη τιμή')).toBeNull();
    });

    it('has no card for a product without a price', () => {
        mount({ products: { QR: price('59€') }, bundle: null });
        expect(screen.getAllByRole('article')).toHaveLength(1);
        expect(card('QR PHOTO UPLOAD')).toBeInTheDocument();
    });

    it('is left out when nothing is on sale', () => {
        const { container } = mount({ products: {}, bundle: null });
        expect(container).toBeEmptyDOMElement();
    });
});
