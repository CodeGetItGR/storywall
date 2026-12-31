import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedPricedExtraRows } from '@/components/feed/edit/FeedPricedExtraRows';
import type { PricedExtraView } from '@/hooks/usePricedExtras';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(cleanup);

const row = (overrides: Partial<PricedExtraView> = {}): PricedExtraView => ({
    id: 'qr',
    name: 'QR photos',
    icon: '/icons/modules/gallery.svg',
    tag: '+44€',
    checked: false,
    isLocked: false,
    href: null,
    ...overrides,
});

function renderRows(items: PricedExtraView[]) {
    const onPick = vi.fn();
    render(<FeedPricedExtraRows items={items} onPick={onPick} />);
    return onPick;
}

describe('FeedPricedExtraRows', () => {
    it('is a checkbox with the name and the price, and picks on a tap', () => {
        const onPick = renderRows([row()]);
        const box = screen.getByRole('checkbox', { name: 'QR photos, +44€' });
        expect(box).not.toBeChecked();
        expect(screen.getByAltText('QR photos')).toBeInTheDocument();
        fireEvent.click(box);
        expect(onPick).toHaveBeenCalledWith('qr');
    });

    it('takes no tap when it is locked, and is still read', () => {
        const onPick = renderRows([row({ checked: true, isLocked: true, tag: 'Included' })]);
        const box = screen.getByRole('checkbox', { name: 'QR photos, Included' });
        expect(box).toBeChecked();
        expect(box).toHaveAttribute('aria-disabled', 'true');
        expect(box).toBeEnabled();
        fireEvent.click(box);
        expect(onPick).not.toHaveBeenCalled();
    });

    it('is a link to the payment on a paid event', () => {
        renderRows([row({ href: '/events/e1/checkout' })]);
        expect(screen.queryByRole('checkbox')).toBeNull();
        expect(screen.getByRole('link', { name: 'QR photos, +44€' })).toHaveAttribute('href', '/events/e1/checkout');
    });
});
