'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import { loadPicture } from '@/lib/openings/loadPicture';
import type { OpeningComponent } from '@/lib/openings/opening';
import { type OpeningLook, openingPictures } from '@/lib/openings/openingLook';
import type { OpeningId } from '@/lib/openings/openings';
import { OPENINGS } from '@/lib/openings/registry';

// An opening once its code and its pictures are here; null until then, or while none is asked for.
export function useReadyOpening(id: OpeningId | null, look: OpeningLook, onFail: () => void): OpeningComponent | null {
    const [ready, setReady] = useState<{ id: OpeningId; Component: OpeningComponent } | null>(null);
    const fail = useEffectEvent(onFail);

    useEffect(() => {
        if (!id) return;
        let left = false;
        const pictures = openingPictures(look, window.innerWidth);
        Promise.all([OPENINGS[id](), ...pictures.map(loadPicture)]).then(
            ([Component]) => {
                if (!left) setReady({ id, Component });
            },
            () => {
                if (!left) fail();
            },
        );
        return () => {
            left = true;
        };
    }, [id, look]);

    return ready?.id === id ? ready.Component : null;
}
