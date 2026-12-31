'use client';

import { useCallback } from 'react';

import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedModuleBlock } from '@/components/feed/layout/FeedModuleBlock';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { MembersOnlyLock } from '@/components/feed/membersOnly/MembersOnlyLock';
import { FeedScheduleBlock } from '@/components/feed/sections/FeedScheduleBlock';
import { GuestVoteCard } from '@/components/feed/sections/GuestVoteCard';
import { PublicFeedGiftBlock } from '@/components/publicFeed/PublicFeedGiftBlock';
import type { usePublicFeedView } from '@/hooks/usePublicFeedView';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { coverGraduates } from '@/lib/feedGraduates';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import { drawsScheduleTimeline } from '@/lib/feedSchedule';
import type { FeedTopArt } from '@/lib/feedTopArt';
import { HE_OR_SHE_MODULE } from '@/lib/heOrShe';
import type { InvitationSection } from '@/lib/invitation/sections';

// The pieces the signed-out page hands the feed's top (KAN-246): the cover without a host's tools, module blocks
// whose Open joins first, and the locks of members-only sections. Where nobody can join, neither is drawn, but the gift
// account and Boy or Girl? are, in place.
export function usePublicFeedParts(view: ReturnType<typeof usePublicFeedView>) {
    const { event, coverEvent, moduleHref, locks, lockName, joinHref, giftAccount, guestVote } = view;

    const cover = useCallback(
        (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={false}
                wishlist={false}
                buttons={false}
                graduates={coverGraduates(coverSection)}
                graduatesCtx={coverTop.ctx}
            />
        ),
        [coverEvent],
    );

    // The schedule's timeline, the gift account, the Boy or Girl? vote, or the module's name with Open.
    const moduleBlock = useCallback(
        (section: InvitationSection) => {
            const key = moduleOfBlock(section);
            if (!key || !isModuleAvailable(event.modules, key)) return null;
            if (drawsScheduleTimeline(section, event)) return <FeedScheduleBlock event={event} />;
            if (key === 'wishlist' && giftAccount) return <PublicFeedGiftBlock eventType={event.eventType} account={giftAccount} />;
            if (key === HE_OR_SHE_MODULE && guestVote) return <GuestVoteCard {...guestVote} eventType={event.eventType} />;
            const href = moduleHref(key);
            return href ? <FeedModuleBlock module={key} eventType={event.eventType} href={href} available /> : null;
        },
        [event, giftAccount, guestVote, moduleHref],
    );

    const locked = useCallback(
        (after: string | null) =>
            joinHref ? locks.get(after)?.map((lock) => <MembersOnlyLock key={lock.id} title={lockName(lock.type)} joinHref={joinHref} />) : null,
        [joinHref, lockName, locks],
    );

    return { cover, moduleBlock, locked };
}
