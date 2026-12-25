'use client';

import { useEffect, useState } from 'react';

import type { OpeningComponent } from '@/lib/openings/opening';
import { OPENING_IDS, type OpeningId } from '@/lib/openings/openings';
import { OPENINGS } from '@/lib/openings/registry';

type OpeningComponents = Partial<Record<OpeningId, OpeningComponent>>;

// Every opening, for the host's choices: each is here once its code has loaded.
export function useOpeningComponents(): OpeningComponents {
    const [components, setComponents] = useState<OpeningComponents>({});

    useEffect(() => {
        let left = false;
        for (const id of OPENING_IDS) {
            // One that doesn't load keeps its card, without the picture.
            OPENINGS[id]().then(
                (Component) => !left && setComponents((current) => ({ ...current, [id]: Component })),
                () => undefined,
            );
        }
        return () => {
            left = true;
        };
    }, []);

    return components;
}
