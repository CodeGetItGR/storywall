import { type RefObject, useEffect, useRef, useState } from 'react';

// How long a closed menu waits before it opens by itself again.
const BACK_TO_AUTO_MS = 3500;

export type HeroMenuMode = 'auto' | 'open' | 'shut';

function isShowing(item: Element | null | undefined): boolean {
    return item ? Number(getComputedStyle(item).opacity) > 0.5 : false;
}

// The + menu of the hero's phone. It opens and closes by itself; a tap opens it for as long as the visitor wants, or
// closes the one showing.
export function useHeroMenu(itemRef: RefObject<HTMLElement | null>) {
    const [mode, setMode] = useState<HeroMenuMode>('auto');
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => () => clearTimeout(timer.current), []);

    function handleTap() {
        clearTimeout(timer.current);
        const item = itemRef.current?.firstElementChild;
        const isShown = mode === 'open' || (mode === 'auto' && isShowing(item));
        setMode(isShown ? 'shut' : 'open');
        if (isShown) timer.current = setTimeout(() => setMode('auto'), BACK_TO_AUTO_MS);
    }

    return { mode, handleTap };
}
