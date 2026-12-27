'use client';

import { useCallback } from 'react';

import { FeedModuleBlock } from '@/components/feed/layout/FeedModuleBlock';
import { FeedGalleryModule, FeedWishbookModule } from '@/components/feed/modules/FeedModuleContentBlocks';
import { FeedScheduleBlock } from '@/components/feed/sections/FeedScheduleBlock';
import { useAuth } from '@/hooks/useAuth';
import { useFeedScheduleCardPart } from '@/hooks/useFeedScheduleCardPart';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { feedModuleToolHref, moduleOfBlock } from '@/lib/feedModuleBlocks';
import { drawsScheduleCard, drawsScheduleTimeline } from '@/lib/feedSchedule';
import type { InvitationSection } from '@/lib/invitation/sections';

// What FeedTopFrame draws inside a module block (plan 7c): the block, opening the module's tool for a member. Schedule
// draws its timeline instead, or the hosts' card while it has no sessions.
// underTools: in edit mode, with room for the block's tools. asGuest: in the setup guide, edit mode and preview, where a
// host sees the wishbook as a guest will.
type FeedModuleBlockOptions = { underTools?: boolean; asGuest?: boolean };

export function useFeedModuleBlockPart(event: EventDetailResponseDto, { underTools = false, asGuest = false }: FeedModuleBlockOptions = {}) {
    const { id, eventType, modules } = event;
    const scheduleCard = useFeedScheduleCardPart(event, underTools);
    const { isAuthenticated } = useAuth();
    return useCallback(
        (section: InvitationSection) => {
            const key = moduleOfBlock(section);
            if (!key) return null;
            if (drawsScheduleCard(section, event)) return scheduleCard(section);
            if (drawsScheduleTimeline(section, event)) return <FeedScheduleBlock event={event} underTools={underTools} />;
            if (key === 'gallery' || key === 'wishbook') {
                // A signed-out visitor can't read photos or wishes: these two blocks aren't drawn for them.
                if (!isAuthenticated) return null;
                const available = isModuleAvailable(modules, key);
                if (key === 'gallery') return <FeedGalleryModule event={event} available={available} underTools={underTools} />;
                return <FeedWishbookModule event={event} available={available} underTools={underTools} asGuest={asGuest} />;
            }
            return (
                <FeedModuleBlock
                    module={key}
                    eventType={eventType}
                    href={feedModuleToolHref(id, key)}
                    available={isModuleAvailable(modules, key)}
                    underTools={underTools}
                />
            );
        },
        [asGuest, event, eventType, id, isAuthenticated, modules, scheduleCard, underTools],
    );
}
