'use client';

import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import { FeedGalleryBlock, type FeedGalleryUpload } from '@/components/feed/modules/FeedGalleryBlock';
import type { FeedMosaicTile } from '@/components/feed/modules/FeedGalleryMosaic';
import { FeedWishbookBlock } from '@/components/feed/modules/FeedWishbookBlock';
import type { FeedWish } from '@/components/feed/modules/FeedWishCard';
import { FeedPromptSection } from '@/components/feed/sections/FeedPromptSection';
import { FeedScheduleBlock } from '@/components/feed/sections/FeedScheduleBlock';
import { FeedScheduleTimeline } from '@/components/feed/sections/FeedScheduleTimeline';
import { type FeedScheduleDayItems, useFeedScheduleDays } from '@/hooks/useFeedSchedule';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { routes } from '@/lib/routes';

import type { PhaseCardKind } from './phaseActions';

// The content a card needs that the event doesn't carry: the host's photo prompt, the gallery's photos and the
// guest's wishes, as the page's hooks would give them.
export type PhaseCardData = {
    promptText: string;
    photos: readonly FeedMosaicTile[];
    morePhotos: number;
    wishes: readonly FeedWish[];
    upload: FeedGalleryUpload | null;
};

type PhaseCardProps = { kind: PhaseCardKind; event: EventDetailResponseDto; data: PhaseCardData };

// KAN-320 prototype: the one card above the first post, drawn with today's blocks.
export function PhaseCard({ kind, event, data }: PhaseCardProps) {
    const moduleCopy = useModuleCopy(event.eventType);

    if (kind === 'rsvp') return <FeedRsvpBlock eventId={event.id} deadline={event.schedule.rsvpDeadline ?? null} />;
    if (kind === 'schedule') return <FeedScheduleBlock event={event} />;
    if (kind === 'nowNext') return <NowAndNext event={event} heading={moduleCopy('schedule').name} />;
    if (kind === 'photoPrompt') return <FeedPromptSection text={data.promptText} />;
    if (kind === 'gallery') {
        return (
            <FeedGalleryBlock
                name={moduleCopy('gallery').name}
                tiles={data.photos}
                more={data.morePhotos}
                loading={false}
                photosHref={routes.events.tools.gallery(event.id)}
                upload={data.upload}
                archiveNote={false}
                available
            />
        );
    }
    return (
        <FeedWishbookBlock
            name={moduleCopy('wishbook').name}
            wishes={data.wishes}
            loading={false}
            isHost={false}
            writeHref={routes.events.tools.wishbook(event.id)}
            listHref={data.wishes.length > 0 ? routes.events.tools.wishbook(event.id) : null}
            total={data.wishes.length}
            available
        />
    );
}

// On the day: the session under way and the one after it, from today's schedule timeline.
function NowAndNext({ event, heading }: { event: EventDetailResponseDto; heading: string }) {
    const days = useFeedScheduleDays(event);
    const today = days[0];
    if (!today) return null;
    const now = today.items.findIndex((item) => item.state === 'now');
    const first = Math.max(now, 0);
    const shown: FeedScheduleDayItems[] = [{ ...today, label: null, items: today.items.slice(first, first + 2) }];
    return <FeedScheduleTimeline event={event} heading={heading} days={shown} />;
}
