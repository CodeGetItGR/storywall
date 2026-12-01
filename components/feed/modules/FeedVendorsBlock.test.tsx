import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedVendorsBlock } from '@/components/feed/modules/FeedVendorsBlock';
import { FEED_VENDORS } from '@/components/feed/modules/feedVendorsFixtures';
import en from '@/messages/en.json';

afterEach(cleanup);

function renderBlock(props: Partial<ComponentProps<typeof FeedVendorsBlock>> = {}) {
    const onOpen = vi.fn();
    const view = render(
        <NextIntlClientProvider locale="en" messages={en} timeZone="Europe/Athens">
            <FeedVendorsBlock name="Vendors" vendors={FEED_VENDORS} loading={false} onOpen={onOpen} {...props} />
        </NextIntlClientProvider>,
    );
    return { ...view, onOpen };
}

describe('FeedVendorsBlock', () => {
    it('lists each vendor with their name and type', () => {
        renderBlock();
        expect(screen.getByRole('heading', { name: 'Vendors' })).toBeTruthy();
        expect(screen.getAllByRole('listitem')).toHaveLength(3);
        expect(screen.getByText('Lens & Light')).toBeTruthy();
        expect(screen.getByText(en.Vendors.types.PHOTOGRAPHER)).toBeTruthy();
        expect(screen.getByText(en.Vendors.types.MUSIC)).toBeTruthy();
    });

    it('opens the tapped vendor', () => {
        const { onOpen } = renderBlock();
        fireEvent.click(screen.getByRole('button', { name: /Bloom Atelier/ }));
        expect(onOpen).toHaveBeenCalledWith(FEED_VENDORS[1]);
    });

    it('draws nothing for guests while no vendor is listed or the list loads', () => {
        expect(renderBlock({ vendors: [] }).container.innerHTML).toBe('');
        cleanup();
        expect(renderBlock({ loading: true }).container.innerHTML).toBe('');
    });

    it('keeps the block with the empty line in edit mode', () => {
        renderBlock({ vendors: [], underTools: true });
        expect(screen.getByRole('heading', { name: 'Vendors' })).toBeTruthy();
        expect(screen.getByText(en.Vendors.list.empty)).toBeTruthy();
    });

    it('gives every logo alt text', () => {
        renderBlock();
        for (const image of screen.getAllByRole('img')) expect(image.getAttribute('alt')).toBeTruthy();
    });
});
