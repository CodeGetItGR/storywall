import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteAnchor } from '@/components/site/shared/SiteAnchor';
import { WhenOffered } from '@/components/site/shared/WhenOffered';
import { useSiteSelection } from '@/hooks/useSiteSelection';
import { SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import { NO_SITE_PRICES, siteSales, type SiteTypeSale } from '@/lib/site/prices';
import { SiteSelectionProvider } from '@/providers/site/SiteSelectionProvider';

const publicGet = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', () => ({ api: { publicGet } }));

const SALES = siteSales(SITE_CONFIG_WITH_BIRTHDAYS);

function selectionOf({ requested = null, sales = SALES }: { requested?: string | null; sales?: readonly SiteTypeSale[] | null } = {}) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <NextIntlClientProvider locale="el" messages={{}}>
            <QueryClientProvider client={client}>
                <SiteSelectionProvider requested={requested} sales={sales}>
                    {children}
                </SiteSelectionProvider>
            </QueryClientProvider>
        </NextIntlClientProvider>
    );
    return { wrapper, ...renderHook(() => useSiteSelection(), { wrapper }) };
}

beforeEach(() => {
    publicGet.mockReset().mockResolvedValue(SITE_CONFIG_WITH_BIRTHDAYS);
    window.history.replaceState(null, '', '/el?utm_source=ad#paketa');
});
afterEach(cleanup);

describe('the event type of a public page', () => {
    it('opens on weddings, or on the one in the address', () => {
        expect(selectionOf().result.current).toMatchObject({ eventType: 'WEDDING', prices: { products: { INVITATION: { label: '75€' } } } });
        expect(selectionOf({ requested: 'birthday' }).result.current).toMatchObject({
            eventType: 'BIRTHDAY',
            prices: { products: { INVITATION: { label: '29,99€' } } },
        });
        expect(publicGet).not.toHaveBeenCalled();
    });

    it('changes every price and link at once, and the address with them', () => {
        const { result } = selectionOf();
        expect(result.current.hrefFor('/el/social-feed')).toBe('/el/social-feed');
        act(() => result.current.selectEventType('BIRTHDAY'));
        expect(result.current.prices.products.QR?.label).toBe('14,99€');
        expect(result.current.hrefFor('/el/social-feed')).toBe('/el/social-feed?type=birthday');
        expect(window.location.search + window.location.hash).toBe('?utm_source=ad&type=birthday#paketa');
        act(() => result.current.selectEventType('WEDDING'));
        expect(result.current.prices.products.QR?.label).toBe('59€');
        expect(window.location.search).toBe('?utm_source=ad');
        expect(publicGet).not.toHaveBeenCalled();
    });

    it('asks for the prices only when the server had none', async () => {
        const { result } = selectionOf({ requested: 'birthday', sales: null });
        expect(result.current).toMatchObject({ eventType: null, prices: NO_SITE_PRICES });
        await waitFor(() => expect(result.current.eventType).toBe('BIRTHDAY'));
        expect(publicGet).toHaveBeenCalledTimes(1);
    });
});

describe('what the page offers', () => {
    it('is what the event type sells', () => {
        const [wedding] = SALES;
        const only = { ...wedding, sold: wedding.sold.filter(({ product }) => product === 'QR') };
        const { isOffered } = selectionOf({ sales: [only] }).result.current;
        expect((['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'ALL'] as const).filter(isOffered)).toEqual(['QR']);
    });

    it('is the four products, and never all of them together, while nothing is on sale', () => {
        const { isOffered } = selectionOf({ sales: [] }).result.current;
        expect((['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'ALL'] as const).filter(isOffered)).toEqual(['INVITATION', 'FEED', 'QR', 'WISHBOOK']);
    });
});

describe('the parts that follow it', () => {
    it('puts the type in a link, and leaves a part out with what stays in its place', () => {
        const [wedding] = SALES;
        const { wrapper } = selectionOf({ sales: [{ ...wedding, sold: wedding.sold.filter(({ product }) => product === 'QR') }] });
        render(
            <>
                <SiteAnchor className="mine" href="/events/new?product=QR">
                    QR
                </SiteAnchor>
                <WhenOffered product="QR">Shown</WhenOffered>
                <WhenOffered otherwise={<span id="products" />} product="FEED">
                    Hidden
                </WhenOffered>
            </>,
            { wrapper },
        );
        expect(screen.getByRole('link', { name: 'QR' })).toHaveAttribute('href', '/events/new?product=QR&type=wedding');
        expect(screen.getByRole('link', { name: 'QR' })).toHaveClass('mine');
        expect(screen.getByText('Shown')).toBeInTheDocument();
        expect(screen.queryByText('Hidden')).toBeNull();
        expect(document.getElementById('products')).not.toBeNull();
    });
});
