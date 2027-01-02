'use client';

import { AddToCalendarSheet } from '@/components/feed/AddToCalendarSheet';
import { useEventPageBar } from '@/hooks/useEventPageBar';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { EventDetailResponseDto } from '@/lib/api/types';

import { FeedPhaseBar } from './FeedPhaseBar';

type EventPageBarProps = { event: EventDetailResponseDto; items: MobileTabBarItems; hidden: boolean; canCompose: boolean };

// KAN-320: the phone bar on an event's other pages, with its own Add to calendar sheet (the feed draws its own).
export function EventPageBar({ event, items, hidden, canCompose }: EventPageBarProps) {
    const { bar, calendar } = useEventPageBar(event);

    return (
        <>
            {/* Bar */}
            <FeedPhaseBar bar={bar} items={items} hidden={hidden} canCompose={canCompose} />

            {/* Add to calendar, from the bar's Save date */}
            {calendar.available && (
                <AddToCalendarSheet
                    open={calendar.open}
                    onClose={calendar.closeSheet}
                    entries={calendar.entries}
                    selectedIndex={calendar.selectedIndex}
                    onSelectEntry={calendar.selectEntry}
                    links={calendar.links}
                />
            )}
        </>
    );
}
