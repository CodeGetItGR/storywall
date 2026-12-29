'use client';

import { useTranslations } from 'next-intl';
import { Suspense } from 'react';

import { EventInfoSection } from '@/components/feed/EventInfoSection';
import { FeedPageSkeleton } from '@/components/feed/FeedPageSkeleton';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import { PageEndLine } from '@/components/feed/layout/PageEndLine';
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
    const skeleton = <FeedPageSkeleton header="hidden" />;
    if (opening.waiting) {
        return (
            <>
                {/* Opening */}
                {overlay}
                {skeleton}
            </>
        );
    }

    return (
        <>
            {/* Opening */}
            {overlay}
            {/* Its own boundary: a part loading its code under the opening would otherwise hide the opening too */}
            <Suspense fallback={skeleton}>
                <div ref={pageRef} className={cn('outline-none', feedColumnClass(mode === 'invitation' && isReadyInvitation(event)), 'pb-10')}>
                    {/* Invitation */}
                    <FeedTop
                        view={top}
                        mode={mode}
                        signedOut
                        cover={cover}
                        dateRow={<EventInfoSection event={event} placeHref={null} className="mt-3 w-full px-4" />}
                        stories={null}
                        rsvp={
                            rsvp.view === 'none' ? null : (
                                // The form's code comes after the page: only its own place waits.
                                <Suspense fallback={null}>
                                    <PublicFeedRsvpBlock event={event} rsvp={rsvp} />
                                </Suspense>
                            )
                        }
                        moduleBlock={moduleBlock}
                        locked={locked}
                    />

                    {/* Watch the opening again */}
                    {opening.playAgain && (
                        <PageEndLine>
                            <OpeningAgainButton onPlay={opening.playAgain} />
                        </PageEndLine>
                    )}

                    {/* Photos and posts, behind joining */}
                    {joinHref && <MembersOnlyLock title={t('feed')} joinHref={joinHref} />}
                </div>
            </Suspense>
        </>
    );
}
