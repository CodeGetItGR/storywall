'use client';

import { useCallback, useMemo, useState } from 'react';

import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import { setupConfig, type SetupStepId } from '@/lib/invitationSetup/config';
import { opensByItself } from '@/lib/invitationSetup/opening';

type OpenGuide = { startOn?: SetupStepId };

// The setup guide on a visitor's invitation: open until it is closed or finished, then from the editor's button. guide is
// null while it is closed; reopen is absent for an event type without one.
export function useVisitorGuide({ event, flush }: Pick<VisitorTrial, 'event' | 'flush'>) {
    const [guide, setGuide] = useState<OpenGuide | null>(() => (opensByItself(event) ? {} : null));
    const close = useCallback(() => setGuide(null), []);
    const hasGuide = setupConfig(event.eventType) !== null;

    const reopen = useMemo(() => {
        if (!hasGuide) return undefined;
        // The editor goes away: a photo on its way gets its place first. What couldn't be saved stays in the copy.
        const openOn = (next: OpenGuide) => async () => {
            await flush();
            setGuide(next);
        };
        const open = openOn({});
        const openPlaces = openOn({ startOn: 'place' });
        return { open: () => void open(), openPlaces: () => void openPlaces() };
    }, [flush, hasGuide]);

    return { guide, close, reopen };
}
