'use client';

import { useSyncExternalStore } from 'react';

import type { Size } from '@/lib/openings/opening';

let last: Size = { width: 0, height: 0 };

function subscribe(listener: () => void): () => void {
    window.addEventListener('resize', listener);
    return () => window.removeEventListener('resize', listener);
}

// The same object until it changes.
function read(): Size {
    const { innerWidth: width, innerHeight: height } = window;
    if (last.width !== width || last.height !== height) last = { width, height };
    return last;
}

const SERVER: Size = { width: 390, height: 844 };
const readServer = () => SERVER;

export function useWindowSize(): Size {
    return useSyncExternalStore(subscribe, read, readServer);
}
