'use client';

import { useMemo } from 'react';

import type { PartnerBrandingDto, PostResponseDto } from '@/lib/api/types';
import { withPartnerCards } from '@/lib/feed/partnerBranding';
import { withPromptCards } from '@/lib/feed/promptCards';

/** The feed's posts with the event's partner cards and, when the host set one, the photo prompt placed between them. */
export function useFeedItems(posts: PostResponseDto[], partnerBranding: PartnerBrandingDto | null, hasPrompt = false) {
    const placement = partnerBranding?.placement ?? null;
    return useMemo(() => {
        const items = withPartnerCards(posts, placement);
        return hasPrompt ? withPromptCards(items, posts.length) : items;
    }, [hasPrompt, posts, placement]);
}
