'use client';

import { useMemo } from 'react';

import type { PartnerBrandingDto, PostResponseDto } from '@/lib/api/types';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import { withPromptCard } from '@/lib/feed/promptCards';

// postCount: all the event's posts, not only the loaded ones. always: the prompt shows in a feed of any length.
type FeedItemsPrompt = { shown: boolean; postCount: number; always: boolean };

/** The feed's posts with the event's partner cards and, when the host set one, the photo prompt placed between them. */
export function useFeedItems(posts: PostResponseDto[], partnerBranding: PartnerBrandingDto | null, { shown, postCount, always }: FeedItemsPrompt) {
    const placement = partnerBranding?.placement ?? null;
    return useMemo(() => {
        const items = withPartnerCards(posts, placement);
        return shown ? withPromptCard(items, postCount, always) : items;
    }, [always, placement, postCount, posts, shown]);
}
