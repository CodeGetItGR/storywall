'use client';

import { createContext, type ReactNode, type RefCallback, useContext } from 'react';

import type { EventDetailResponseDto, ModuleKeyConvention, PostResponseDto } from '@/lib/api/types';

type FeedPageContextValue = {
    event: EventDetailResponseDto;
    eventId: string;
    currentMemberRsvpId: string | null;
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    isHost: boolean;
    // The viewer's role is still loading: isHost may still turn true.
    isRoleLoading: boolean;
    loadMoreRef: RefCallback<HTMLDivElement>;
    loadingMoreLabel: string;
    moduleFlags: Record<ModuleKeyConvention, boolean>;
    // All the event's posts; posts are the ones loaded.
    postCount: number;
    posts: PostResponseDto[];
};

const FeedPageContext = createContext<FeedPageContextValue | null>(null);

export function FeedPageProvider({ children, value }: { children: ReactNode; value: FeedPageContextValue }) {
    return <FeedPageContext.Provider value={value}>{children}</FeedPageContext.Provider>;
}

export function useFeedPage() {
    const context = useContext(FeedPageContext);
    if (!context) {
        throw new Error('useFeedPage must be used within FeedPageProvider');
    }

    return context;
}
