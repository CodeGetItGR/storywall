import { render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useFeedModuleBlockPart } from '@/hooks/useFeedModuleBlockPart';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedModuleSection } from '@/lib/feedModuleBlocks';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('@/hooks/useFeedScheduleCardPart', () => ({ useFeedScheduleCardPart: () => () => null }));
vi.mock('@/components/feed/modules/FeedModuleContentBlocks', () => ({
    FeedGalleryModule: () => <p>gallery</p>,
    FeedWishbookModule: ({ asGuest, underTools }: { asGuest: boolean; underTools: boolean }) => (
        <p>
            {asGuest ? 'as a guest' : 'as its member'}, {underTools ? 'with tools' : 'no tools'}
        </p>
    ),
}));

const event = { id: 'e1', eventType: 'WEDDING', status: 'ACTIVE', modules: [] } as unknown as EventDetailResponseDto;
const drawn = (options?: Parameters<typeof useFeedModuleBlockPart>[1]) => {
    const { result } = renderHook(() => useFeedModuleBlockPart(event, options));
    render(<>{result.current(feedModuleSection('wishbook'))}</>);
};

describe('useFeedModuleBlockPart', () => {
    it('draws the wishbook for the member who reads the feed', () => {
        drawn();
        expect(screen.getByText('as its member, no tools')).toBeInTheDocument();
    });

    it('draws the wishbook as a guest gets it where a host previews or edits', () => {
        drawn({ asGuest: true, underTools: true });
        expect(screen.getByText('as a guest, with tools')).toBeInTheDocument();
    });
});
