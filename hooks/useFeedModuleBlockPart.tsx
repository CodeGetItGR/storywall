'use client';

import { useCallback } from 'react';

import { FeedModuleBlock } from '@/components/feed/layout/FeedModuleBlock';
import { FeedGalleryModule, FeedGiftModule, FeedWishbookModule } from '@/components/feed/modules/FeedModuleContentBlocks';
import { FeedScheduleBlock } from '@/components/feed/sections/FeedScheduleBlock';
import { GuestVotePicture } from '@/components/feed/sections/GuestVotePicture';
import { useAuth } from '@/hooks/useAuth';
import { useFeedScheduleCardPart } from '@/hooks/useFeedScheduleCardPart';
import type { TypedGiftAccount } from '@/hooks/useInvitationGift';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { feedModuleToolHref, moduleOfBlock } from '@/lib/feedModuleBlocks';
import { drawsScheduleCard, drawsScheduleTimeline } from '@/lib/feedSchedule';
import { HE_OR_SHE_MODULE } from '@/lib/heOrShe';
import type { InvitationSection } from '@/lib/invitation/sections';
import { isTrialEvent } from '@/lib/invitationTrial/trialEvent';

// What FeedTopFrame draws inside a module block (plan 7c): the block, opening the module's tool for a member. Schedule
// draws its timeline instead, or the hosts' card while it has no sessions.
// underTools: in edit mode, with room for the block's tools. asGuest: in the setup guide, edit mode and preview, where a
// host sees the wishbook and the gifts as a guest will. typedGift: the gift account as typed in the setup guide.
type FeedModuleBlockOptions = { underTools?: boolean; asGuest?: boolean; typedGift?: TypedGiftAccount };

export function useFeedModuleBlockPart(
    event: EventDetailResponseDto,
    { underTools = false, asGuest = false, typedGift }: FeedModuleBlockOptions = {},
) {
    const { id, eventType, modules, status } = event;
    const scheduleCard = useFeedScheduleCardPart(event, underTools);
    const { isAuthenticated } = useAuth();
    // A design with no event yet: nothing to read or open, so each block is its empty self with its button off.
    const hasNoPages = isTrialEvent(id);
    return useCallback(
        (section: InvitationSection) => {
            const key = moduleOfBlock(section);
            if (!key) return null;
            if (drawsScheduleCard(section, event)) return scheduleCard(section);
            if (drawsScheduleTimeline(section, event)) return <FeedScheduleBlock event={event} underTools={underTools} />;
            if (key === 'gallery' || key === 'wishbook') {
                // A signed-out visitor can't read photos or wishes: these two blocks aren't drawn for them.
                if (!isAuthenticated && !hasNoPages) return null;
                const available = isModuleAvailable(modules, key) && !hasNoPages;
                if (key === 'gallery') return <FeedGalleryModule event={event} available={available} underTools={underTools} />;
                return <FeedWishbookModule event={event} available={available} underTools={underTools} asGuest={asGuest} />;
            }
            const available = isModuleAvailable(modules, key) && !hasNoPages;
            if (key === 'wishlist')
                return <FeedGiftModule event={event} available={available} underTools={underTools} asGuest={asGuest} typed={typedGift} />;
            // Where nobody joins, guests vote on the invitation itself.
            if (key === HE_OR_SHE_MODULE && asGuest && !isModuleAvailable(modules, 'posts'))
                return <GuestVotePicture eventType={eventType} underTools={underTools} />;
            return (
                <FeedModuleBlock
                    module={key}
                    eventType={eventType}
                    href={feedModuleToolHref(id, key)}
                    // The tool's own page is closed until the event is paid.
                    available={available && status !== 'DRAFT'}
                    underTools={underTools}
                />
            );
        },
        [asGuest, event, eventType, hasNoPages, id, isAuthenticated, modules, scheduleCard, status, typedGift, underTools],
    );
}
