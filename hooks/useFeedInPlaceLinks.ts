'use client';

import { useMemo } from 'react';

import type { EventFieldLinks } from '@/lib/invitation/eventData';
import type { SettingsPart } from '@/lib/settingsPreview';

type InPlaceLinks = { date: EventFieldLinks | undefined; place: EventFieldLinks | undefined };

const ON_THE_EVENT: InPlaceLinks = { date: undefined, place: undefined };

// Where edit mode changes a date or a place that comes from the event, when the event has no pages of its own: in their
// sheet, over the page. Undefined: the event's own pages. The reception has no sheet: openPlaces opens the setup guide
// on it. Both functions must keep their identity.
export function useFeedInPlaceLinks(inPlace: boolean, openPart: (part: SettingsPart) => void, openPlaces?: () => void): InPlaceLinks {
    return useMemo(() => {
        if (!inPlace) return ON_THE_EVENT;
        const opening = (part: SettingsPart): EventFieldLinks => {
            const open = () => openPart(part);
            return { settings: open, schedule: open, rsvp: undefined };
        };
        return { date: opening('date'), place: { ...opening('location'), otherPlace: openPlaces } };
    }, [inPlace, openPart, openPlaces]);
}
