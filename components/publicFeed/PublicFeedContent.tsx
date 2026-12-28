'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { EventInfoSection } from '@/components/feed/EventInfoSection';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
import { PublicFeedRsvpBlock } from '@/components/publicFeed/PublicFeedRsvpBlock';
import { usePublicFeedParts } from '@/hooks/usePublicFeedParts';
import type { usePublicFeedView } from '@/hooks/usePublicFeedView';
import { feedColumnClass } from '@/lib/feedColumn';
import { isReadyInvitation } from '@/lib/feedStarterSections';
import { cn } from '@/lib/utils';

type PublicFeedContentProps = { view: ReturnType<typeof usePublicFeedView> };

// The join link's page for a guest with no account (KAN-246): the invitation, members-only sections locked in place,
// RSVP without an account, and one lock at the end for the photos and posts.
export function PublicFeedContent({ view }: PublicFeedContentProps) {
    const t = useTranslations('FeedLayout.locked');
    const { event, eventId, top, mode, rsvp, joinHref } = view;
    const arrival = useMemo(() => ({ seenAs: eventId }), [eventId]);
    const { cover, moduleBlock, locked } = usePublicFeedParts(view);

    return (
        <div className={cn(feedColumnClass(mode === 'invitation' && isReadyInvitation(event)), 'pb-10')}>
            {/* Invitation */}
            <FeedTop
                view={top}
                mode={mode}
                signedOut
                cover={cover}
                dateRow={<EventInfoSection event={event} placeHref={null} className="mt-3 w-full px-4" />}
                stories={null}
                rsvp={rsvp.view === 'none' ? null : <PublicFeedRsvpBlock event={event} rsvp={rsvp} />}
                moduleBlock={moduleBlock}
                locked={locked}
                arrival={arrival}
            />

            {/* Photos and posts, behind joining */}
            {joinHref && <MembersOnlyLock title={t('feed')} joinHref={joinHref} />}
        </div>
    );
}
