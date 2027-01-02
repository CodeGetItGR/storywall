import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { usePublicFeedParts } from '@/hooks/usePublicFeedParts';
import { feedModuleSection } from '@/lib/feedModuleBlocks';

vi.mock('@/components/feed/layout/FeedCoverBlock', () => ({ FeedCoverBlock: () => null }));
vi.mock('@/components/feed/layout/FeedModuleBlock', () => ({ FeedModuleBlock: ({ href }: { href: string }) => <p>opens {href}</p> }));
vi.mock('@/components/feed/membersOnly/MembersOnlyLock', () => ({ MembersOnlyLock: () => null }));
vi.mock('@/components/feed/sections/FeedScheduleBlock', () => ({ FeedScheduleBlock: () => null }));
vi.mock('@/components/publicFeed/PublicFeedGiftBlock', () => ({
    PublicFeedGiftBlock: ({ account }: { account: { iban: string } }) => <p>gift {account.iban}</p>,
}));

vi.mock('@/components/feed/sections/GuestVoteCard', () => ({
    GuestVoteCard: ({ token, eventId }: { token: string; eventId: string }) => (
        <p>
            votes {token} {eventId}
        </p>
    ),
}));

const ACCOUNT = { iban: 'GR1601101250000000012300695', accountHolder: 'Maria', bankName: 'Bank', note: null };
const gifts = feedModuleSection('wishlist', () => 'gifts');

function drawGifts(view: { giftAccount: typeof ACCOUNT | null; href: string | null; modules?: string[] }) {
    const { modules = ['save_my_date', 'wishlist'] } = view;
    const { result } = renderHook(() =>
        usePublicFeedParts({
            event: { id: 'public-t', eventType: 'WEDDING', modules: modules.map((moduleKey) => ({ moduleKey, isAvailable: true })) },
            coverEvent: {},
            moduleHref: () => view.href,
            joinHref: view.href,
            locks: new Map(),
            lockName: () => '',
            giftAccount: view.giftAccount,
        } as never),
    );
    render(<div data-testid="block">{result.current.moduleBlock(gifts)}</div>);
    return screen.getByTestId('block');
}

function drawVote(view: { guestVote: { token: string; eventId: string } | null; href: string | null; modules?: string[] }) {
    const { modules = ['save_my_date', 'he_or_she'] } = view;
    const { result } = renderHook(() =>
        usePublicFeedParts({
            event: { id: 'public-t', eventType: 'GENDER_REVEAL', modules: modules.map((moduleKey) => ({ moduleKey, isAvailable: true })) },
            coverEvent: {},
            moduleHref: () => view.href,
            joinHref: view.href,
            locks: new Map(),
            lockName: () => '',
            giftAccount: null,
            guestVote: view.guestVote,
        } as never),
    );
    render(<div data-testid="block">{result.current.moduleBlock(feedModuleSection('he_or_she', () => 'vote'))}</div>);
    return screen.getByTestId('block');
}

describe('Boy or Girl? on the signed-out page', () => {
    afterEach(cleanup);

    it('takes votes in place where nobody can join', () => {
        expect(drawVote({ guestVote: { token: 'join', eventId: 'e1' }, href: null })).toHaveTextContent('votes join e1');
    });

    it('keeps the block that opens after joining with Social Feed', () => {
        expect(drawVote({ guestVote: null, href: '/invite/abc' })).toHaveTextContent('opens /invite/abc');
    });

    it('draws nothing without the module', () => {
        expect(drawVote({ guestVote: { token: 'join', eventId: 'e1' }, href: null, modules: ['save_my_date'] })).toBeEmptyDOMElement();
    });
});

describe('usePublicFeedParts', () => {
    afterEach(cleanup);

    it('shows the gift account in place where nobody can join', () => {
        expect(drawGifts({ giftAccount: ACCOUNT, href: null })).toHaveTextContent(`gift ${ACCOUNT.iban}`);
    });

    it('draws nothing without an account or a way in', () => {
        expect(drawGifts({ giftAccount: null, href: null })).toBeEmptyDOMElement();
    });

    it('keeps the block that opens after joining when there is one', () => {
        expect(drawGifts({ giftAccount: null, href: '/invite/abc' })).toHaveTextContent('opens /invite/abc');
    });

    it('draws nothing once the event loses the module', () => {
        expect(drawGifts({ giftAccount: ACCOUNT, href: null, modules: ['save_my_date'] })).toBeEmptyDOMElement();
    });
});
