'use client';

import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import { FeedGalleryModule, FeedWishbookModule } from '@/components/feed/modules/FeedModuleContentBlocks';
import { FeedPromptSection } from '@/components/feed/sections/FeedPromptSection';
import { FeedScheduleBlock } from '@/components/feed/sections/FeedScheduleBlock';
import { FeedScheduleTimeline } from '@/components/feed/sections/FeedScheduleTimeline';
import { useFeedNowAndNext } from '@/hooks/useFeedNowAndNext';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import type { FeedPhaseCard as FeedPhaseCardKind } from '@/lib/feedPhase';

type FeedPhaseCardProps = { kind: FeedPhaseCardKind; event: EventDetailResponseDto; promptText: string };

// KAN-320: the one card above the first post, drawn with today's feed blocks.
export function FeedPhaseCard({ kind, event, promptText }: FeedPhaseCardProps) {
    switch (kind) {
        case 'rsvp':
            return <FeedRsvpBlock eventId={event.id} deadline={event.schedule.rsvpDeadline ?? null} />;
        case 'schedule':
            return <FeedScheduleBlock event={event} />;
        case 'nowNext':
            return <FeedNowAndNext event={event} />;
        case 'photoPrompt':
            return <FeedPromptSection text={promptText} />;
        case 'gallery':
            return <FeedGalleryModule event={event} available underTools={false} />;
        case 'wishbook':
            return <FeedWishbookModule event={event} available underTools={false} />;
    }
}

// On the day: the session under way and the one after it.
function FeedNowAndNext({ event }: { event: EventDetailResponseDto }) {
    const heading = useModuleCopy(event.eventType)('schedule').name;
    const days = useFeedNowAndNext(event);
    if (days.length === 0) return null;
    return <FeedScheduleTimeline event={event} heading={heading} days={days} />;
}
