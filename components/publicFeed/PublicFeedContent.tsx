'use client';

import { useTranslations } from 'next-intl';

import { EventInfoSection } from '@/components/feed/EventInfoSection';
import { FeedPageSkeleton } from '@/components/feed/FeedPageSkeleton';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
import { InvitationOpening } from '@/components/openings/InvitationOpening';
import { OpeningAgainButton } from '@/components/openings/OpeningAgainButton';
import { PublicFeedRsvpBlock } from '@/components/publicFeed/PublicFeedRsvpBlock';
import { useInvitationOpening } from '@/hooks/useInvitationOpening';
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
    const { event, realEventId, top, mode, rsvp, joinHref } = view;
    const { cover, moduleBlock, locked } = usePublicFeedParts(view);
    // The same opening members get, remembered by the event's real id: joining afterwards doesn't show it again (KAN-349).
    const { pageRef, ...opening } = useInvitationOpening({
        event,
        seenId: realEventId,
        top,
        invitation: mode === 'invitation',
        isHost: false,
        settled: true,
    });

    // The opening stands first in both returns, so the one overlay stays while the page arrives under it.
    const overlay = <InvitationOpening opening={opening} event={event} view={top} />;
    if (opening.waiting) {
        return (
            <>
                {/* Opening */}
                {overlay}
                <FeedPageSkeleton header="hidden" />
            </>
        );
    }

    return (
        <>
            {/* Opening */}
            {overlay}
            <div
                ref={pageRef}
                tabIndex={-1}
                className={cn('outline-none', feedColumnClass(mode === 'invitation' && isReadyInvitation(event)), 'pb-10')}
            >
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
                />

                {/* Watch the opening again */}
                {opening.playAgain && <OpeningAgainButton onPlay={opening.playAgain} />}

                {/* Photos and posts, behind joining */}
                <MembersOnlyLock title={t('feed')} joinHref={joinHref} />
            </div>
        </>
    );
}
