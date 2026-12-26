'use client';

import { Fragment, type ReactNode } from 'react';

import { FeedPostRenderer } from '@/components/feed/FeedPostRenderer';
import { PartnerFeedCard } from '@/components/feed/partner/PartnerFeedCard';
import type { PartnerBrandingDto } from '@/lib/api/types';
import type { FeedItem } from '@/lib/feed/partnerBranding';

interface FeedPostListProps {
    items: FeedItem[];
    partnerBranding: PartnerBrandingDto | null;
    eventId: string;
    // The last card is a post and nothing comes after it.
    endsWithPost: boolean;
    // The host's photo prompt, drawn at each of its places (lib/feed/promptCards.ts); slot: the place's card key.
    prompt?: (slot: string) => ReactNode;
}

// The feed's posts, with the partner cards and the photo prompt between them.
export function FeedPostList({ items, partnerBranding, eventId, endsWithPost, prompt }: FeedPostListProps) {
    return (
        // A plain block, so the space around two cards in a row counts once.
        <div>
            {items.map((item, position) => {
                if (item.kind === 'post') {
                    return (
                        <FeedPostRenderer
                            key={item.post.id}
                            post={item.post}
                            isLcpCandidate={item.index === 0}
                            isFirst={item.index === 0}
                            endsPage={endsWithPost && position === items.length - 1}
                        />
                    );
                }
                /* Photo prompt */
                if (item.kind === 'prompt') return <Fragment key={item.key}>{prompt?.(item.key)}</Fragment>;
                /* Partner card */
                return partnerBranding && <PartnerFeedCard key={item.key} branding={partnerBranding} eventId={eventId} />;
            })}
        </div>
    );
}
