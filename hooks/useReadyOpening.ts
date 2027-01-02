'use client';

import { useEffect, useEffectEvent, useState } from 'react';

import { loadPicture } from '@/lib/openings/loadPicture';
import type { OpeningComponent } from '@/lib/openings/opening';
import { type OpeningLook, openingPictures } from '@/lib/openings/openingLook';
import type { OpeningId } from '@/lib/openings/openings';
import { OPENINGS } from '@/lib/openings/registry';
import { getUnzoomedSize } from '@/lib/visualViewport';

// An opening once its code and its pictures are here; null until then, or while none is asked for. Once here it is not
// loaded again: a look that changes can't take it away (onFail), or keep loading it on every render.
export function useReadyOpening(id: OpeningId | null, look: OpeningLook | null, onFail: () => void): OpeningComponent | null {
    const [ready, setReady] = useState<{ id: OpeningId; Component: OpeningComponent } | null>(null);
    const fail = useEffectEvent(onFail);
    const isReady = ready !== null && ready.id === id;

    useEffect(() => {
        if (!id || !look || isReady) return;
        let left = false;
        const pictures = openingPictures(look, getUnzoomedSize(window).width);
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
    }, [id, isReady, look]);

    return isReady ? ready.Component : null;
}
