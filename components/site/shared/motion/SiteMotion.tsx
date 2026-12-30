'use client';

import { type ComponentProps, createContext, useContext, useRef } from 'react';

import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

const SceneContext = createContext<boolean | null>(null);

// Whether the scene around a piece is on screen; null outside a scene.
export function useSiteScene(): boolean | null {
    return useContext(SceneContext);
}

// A picture made of several moving pieces. Its loops start and stop together, so they keep their timing.
// `isActive` off: they wait even on screen.
export function SiteMotion({ children, isActive = true, ...props }: Omit<ComponentProps<'div'>, 'ref'> & { isActive?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const isOnScreen = useSiteOnScreen(ref);

    return (
        <div {...props} ref={ref}>
            <SceneContext.Provider value={isOnScreen && isActive}>{children}</SceneContext.Provider>
        </div>
    );
}
