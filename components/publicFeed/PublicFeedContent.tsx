'use client';

import { useTranslations } from 'next-intl';

import { EventDescription } from '@/components/feed/EventDescription';
import { EventInfoSection } from '@/components/feed/EventInfoSection';
import { FeedTop } from '@/components/feed/layout/FeedTop';
import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
import { PublicFeedRsvpBlock } from '@/components/publicFeed/PublicFeedRsvpBlock';
import { usePublicFeedParts } from '@/hooks/usePublicFeedParts';
import type { usePublicFeedView } from '@/hooks/usePublicFeedView';

type PublicFeedContentProps = { view: ReturnType<typeof usePublicFeedView> };

// The join link's page for a guest with no account (KAN-246): the invitation, members-only sections locked in place,
// RSVP without an account, and one lock at the end for the photos and posts.
export function PublicFeedContent({ view }: PublicFeedContentProps) {
    const t = useTranslations('FeedLayout.locked');
    const { event, top, mode, rsvp, joinHref } = view;
    const { cover, moduleBlock, locked } = usePublicFeedParts(view);

    return (
        <div className="mx-auto flex w-full flex-col pb-10 lg:max-w-2xl">
            {/* Invitation */}
            <FeedTop
                view={top}
                mode={mode}
                signedOut
                cover={cover}
                dateRow={<EventInfoSection event={event} placeHref={null} className="mt-3 w-full px-4" />}
                stories={null}
                description={event.description && <EventDescription eventId={event.id} description={event.description} keepShown />}
                rsvp={rsvp.shown ? <PublicFeedRsvpBlock eventId={event.id} rsvp={rsvp} /> : null}
                moduleBlock={moduleBlock}
                locked={locked}
            />

            {/* Photos and posts, behind joining */}
            <MembersOnlyLock title={t('feed')} joinHref={joinHref} />
        </div>
    );
}
