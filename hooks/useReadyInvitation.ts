'use client';

import { useMemo } from 'react';

import { useSectionHinter } from '@/hooks/useSectionHinter';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isReadyInvitation } from '@/lib/feedStarterSections';
import { createSection } from '@/lib/invitation/newSection';
import type { RenderContext } from '@/lib/invitation/render';

const NO_COPY = () => '';

export type ReadyInvitation = {
    ready: boolean;
    // What the page's render context gets: nothing on an older event.
    ctx: Pick<RenderContext, 'readyText' | 'hint'>;
};

// A new event's invitation reads as ready from the start: guests get the general invitation text until the host writes
// one, and the host sees an example in every empty field (hints: off for guests, and in edit mode, which has its own).
export function useReadyInvitation(event: EventDetailResponseDto, hints: boolean): ReadyInvitation {
    const { eventType } = event;
    const hint = useSectionHinter(eventType);
    const ready = isReadyInvitation(event);
    return useMemo(() => {
        if (!ready) return { ready, ctx: {} };
        const readyText = hint(createSection('invitation', eventType, () => 'ready', NO_COPY), 'text') ?? '';
        return { ready, ctx: hints ? { readyText, hint } : { readyText } };
    }, [eventType, hint, hints, ready]);
}
