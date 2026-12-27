import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FeedTopBar } from '@/components/feed/topBar/FeedTopBar';
import type { FeedQuickAction } from '@/hooks/useFeedQuickActions';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { VendorActionKey } from '@/lib/vendors';

const mocks = vi.hoisted(() => ({
    actions: [] as FeedQuickAction[],
    vendorActions: [] as { key: VendorActionKey; href: string }[],
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useFeedQuickActions', () => ({ useFeedQuickActions: () => mocks.actions }));
vi.mock('@/hooks/useVendorQuickActions', () => ({ useVendorQuickActions: () => mocks.vendorActions }));

const event = { id: 'e1' } as EventDetailResponseDto;
const countdown = <p>countdown</p>;

vi.stubGlobal(
    'ResizeObserver',
    class {
        observe() {}
        disconnect() {}
    },
);

const linkNames = () => screen.getAllByRole('link').map((link) => link.textContent);

describe('FeedTopBar', () => {
    beforeEach(() => {
        mocks.actions = [
            { key: 'photos', label: 'Photos', href: '/q/up?choice=upload' },
            { key: 'wishbook', label: 'Wishbook', href: '/events/e1/tools/wishbook' },
        ];
        mocks.vendorActions = [];
    });
    afterEach(cleanup);

    it('draws the countdown first and then the quick actions', () => {
        const { container } = render(<FeedTopBar event={event} isHost={false} countdown={countdown} />);

        const bar = container.firstElementChild!;
        expect(bar.firstElementChild).toHaveTextContent('countdown');
        expect(bar.lastElementChild).toBe(screen.getByRole('list'));
        expect(linkNames()).toEqual(['Photos', 'Wishbook']);
    });

    it('names each icon for hover and screen readers, with no words on the page', () => {
        render(<FeedTopBar event={event} isHost={false} countdown={countdown} />);

        const photos = screen.getByRole('link', { name: 'Photos' });
        expect(photos).toHaveAttribute('title', 'Photos');
        expect(screen.getByText('Photos')).toHaveClass('sr-only');
    });

    it('spreads the actions over the bar when the countdown is in the header', () => {
        render(<FeedTopBar event={event} isHost={false} countdown={null} />);

        expect(screen.queryByText('countdown')).toBeNull();
        expect(screen.getByRole('list')).toHaveClass('*:mx-auto');
        expect(linkNames()).toEqual(['Photos', 'Wishbook']);
    });

    it("puts a vendor's tools first", () => {
        mocks.vendorActions = [
            { key: 'schedule', href: '/events/e1/schedule' },
            { key: 'announcement', href: '/events/e1/announce' },
            { key: 'rsvpReport', href: '/events/e1/rsvp' },
        ];
        render(<FeedTopBar event={event} isHost={false} countdown={countdown} />);

        expect(linkNames()).toEqual(['quickActions.schedule', 'quickActions.announcement', 'rsvpReport', 'Photos', 'Wishbook']);
    });

    it('centres the countdown when there is no action', () => {
        mocks.actions = [];
        render(<FeedTopBar event={event} isHost={false} countdown={countdown} />);

        expect(screen.queryByRole('list')).toBeNull();
        expect(screen.getByText('countdown').parentElement).toHaveClass('mx-auto');
    });

    it('shows nothing without a countdown and actions', () => {
        mocks.actions = [];
        const { container } = render(<FeedTopBar event={event} isHost={false} countdown={null} />);

        expect(container).toBeEmptyDOMElement();
    });

    it('says when Share copied the link', () => {
        const onClick = vi.fn();
        mocks.actions = [{ key: 'share', label: 'Copied', href: null, onClick, done: true }];
        render(<FeedTopBar event={event} isHost countdown={countdown} />);

        const share = screen.getByRole('button', { name: 'Copied' });
        share.click();
        expect(onClick).toHaveBeenCalledOnce();
        expect(screen.getByText('Copied')).toHaveAttribute('aria-live', 'polite');
    });
});
