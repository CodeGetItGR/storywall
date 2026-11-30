'use client';

import { useCallback } from 'react';

import { GraduatesDateRow } from '@/components/feed/graduates/GraduatesDateRow';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { coverGraduates, showsGraduatesTop } from '@/lib/feedGraduates';
import { feedPlaceHref } from '@/lib/feedMode';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// The feed top's graduatesRow (KAN-306): on a Graduation event whose graduates take the top, the date and place row
// with the Graduates and gift buttons, in both modes; nothing otherwise.
export function useFeedGraduatesRowPart(event: EventDetailResponseDto, wishlist: boolean, editing: boolean) {
    return useCallback(
        (coverSection: InvitationSection, ctx: RenderContext) => {
            const graduates = coverGraduates(coverSection);
            if (!showsGraduatesTop(event.eventType, graduates)) return null;
            return (
                <GraduatesDateRow
                    event={event}
                    placeHref={feedPlaceHref(event)}
                    wishlist={wishlist}
                    graduates={graduates}
                    media={ctx}
                    editing={editing}
                    className="mt-3 w-full px-4"
                />
            );
        },
        [editing, event, wishlist],
    );
}
