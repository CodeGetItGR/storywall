'use client';

import { useMemo } from 'react';

import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedEventData } from '@/lib/feedEventDetails';
import { type EventFieldLinks, eventFieldLinks } from '@/lib/invitation/eventData';
import { dateOnlyEventData } from '@/lib/invitation/eventLinks';

// What feed edit mode's text editing locks (KAN-293): a Date section's words are the event's date, changed in the
// event's settings, where the lock's link goes. Nothing else on the feed follows the event through its texts.
// links: where the date is changed, when it isn't on the event's own pages.
export function useFeedTextLock(event: EventDetailResponseDto, links?: EventFieldLinks | null) {
    return useMemo(
        () => ({ event: dateOnlyEventData(feedEventData(event)), fieldLinks: links === undefined ? eventFieldLinks(event.id) : links }),
        [event, links],
    );
}
