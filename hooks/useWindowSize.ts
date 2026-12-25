'use client';

import { useSyncExternalStore } from 'react';

import type { Size } from '@/lib/openings/opening';
import { getUnzoomedSize } from '@/lib/visualViewport';

let last: Size = { width: 0, height: 0 };

function subscribe(listener: () => void): () => void {
    // The on-screen keyboard changes only the visual viewport.
    const viewport = window.visualViewport;
    window.addEventListener('resize', listener);
    viewport?.addEventListener('resize', listener);
    return () => {
        window.removeEventListener('resize', listener);
        viewport?.removeEventListener('resize', listener);
    };
}

// The same object until it changes.
function read(): Size {
    const { width, height } = getUnzoomedSize(window);
    if (last.width !== width || last.height !== height) last = { width, height };
    return last;
}

const SERVER: Size = { width: 390, height: 844 };
const readServer = () => SERVER;

export function useWindowSize(): Size {
    return useSyncExternalStore(subscribe, read, readServer);
}
