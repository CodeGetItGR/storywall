import { render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import type { FeedModuleKey } from '@/lib/invitation/sections';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('@/hooks/useFeedScheduleCardPart', () => ({ useFeedScheduleCardPart: () => () => null }));
vi.mock('@/components/feed/modules/FeedModuleContentBlocks', () => ({
    FeedGalleryModule: () => <p>gallery</p>,
    FeedGiftModule: ({ asGuest, underTools, typed }: { asGuest: boolean; underTools: boolean; typed?: { iban: string } }) => (
        <p>
            gift {asGuest ? 'as a guest' : 'as its member'}, {underTools ? 'with tools' : 'no tools'}, {typed?.iban ?? 'saved'}
        </p>
    ),
    FeedWishbookModule: ({ asGuest, underTools }: { asGuest: boolean; underTools: boolean }) => (
        <p>
            {asGuest ? 'as a guest' : 'as its member'}, {underTools ? 'with tools' : 'no tools'}
        </p>
    ),
}));

const event = { id: 'e1', eventType: 'WEDDING', status: 'ACTIVE', modules: [] } as unknown as EventDetailResponseDto;
vi.mock('@/components/feed/layout/FeedModuleBlock', () => ({
    FeedModuleBlock: ({ available }: { available: boolean }) => <p>{available ? 'opens' : 'closed'}</p>,
}));

vi.mock('@/components/feed/HeOrSheGuessRow', () => ({ HeOrSheGuessRow: () => <p>guests vote here</p> }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => () => ({ name: 'Boy or Girl?' }) }));

describe('useFeedModuleBlockPart on an unpaid event', () => {
    it("draws another tool's block with its button off, since its page is closed until the event is paid", () => {
        const draw = (status: string) => {
            const quiz = { ...event, status, modules: [{ moduleKey: 'quiz_polls', isAvailable: true }] } as unknown as EventDetailResponseDto;
            const { result } = renderHook(() => useFeedModuleBlockPart(quiz));
            return render(<>{result.current(feedModuleSection('quiz_polls'))}</>).container.textContent;
        };
        expect(draw('ACTIVE')).toBe('opens');
        expect(draw('DRAFT')).toBe('closed');
    });
});

const drawn = (options?: Parameters<typeof useFeedModuleBlockPart>[1], module: FeedModuleKey = 'wishbook') => {
    const { result } = renderHook(() => useFeedModuleBlockPart(event, options));
    render(<>{result.current(feedModuleSection(module))}</>);
};

describe('Boy or Girl? where guests vote from the invitation', () => {
    const draw = (moduleKeys: string[], asGuest: boolean) => {
        const modules = moduleKeys.map((moduleKey) => ({ moduleKey, isAvailable: true }));
        const reveal = { ...event, eventType: 'GENDER_REVEAL', modules } as unknown as EventDetailResponseDto;
        const { result } = renderHook(() => useFeedModuleBlockPart(reveal, { asGuest }));
        return render(<>{result.current(feedModuleSection('he_or_she'))}</>).container;
    };

    it("shows a host the guests' card, with nothing to press", () => {
        const card = draw(['he_or_she'], true);
        expect(card.querySelector('[inert]')).toHaveTextContent('guests vote here');
    });

    it('keeps the tool where guests join, and for the host who opens it', () => {
        expect(draw(['he_or_she', 'posts'], true)).toHaveTextContent('opens');
        expect(draw(['he_or_she'], false)).toHaveTextContent('opens');
    });
});

describe('useFeedModuleBlockPart', () => {
    it('draws the wishbook for the member who reads the feed', () => {
        drawn();
        expect(screen.getByText('as its member, no tools')).toBeInTheDocument();
    });

    it('draws the wishbook as a guest gets it where a host previews or edits', () => {
        drawn({ asGuest: true, underTools: true });
        expect(screen.getByText('as a guest, with tools')).toBeInTheDocument();
    });

    it('draws the gift account in place, or the one being typed in the setup guide', () => {
        drawn(undefined, 'wishlist');
        expect(screen.getByText('gift as its member, no tools, saved')).toBeInTheDocument();
        drawn({ asGuest: true, typedGift: { iban: 'GR16', accountHolder: '', bankName: '' } }, 'wishlist');
        expect(screen.getByText('gift as a guest, no tools, GR16')).toBeInTheDocument();
    });
});
