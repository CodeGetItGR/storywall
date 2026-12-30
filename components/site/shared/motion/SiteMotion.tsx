'use client';

import { type ComponentProps, createContext, useContext, useRef } from 'react';

import { useSiteOnScreen } from '@/hooks/useSiteOnScreen';

const SceneContext = createContext<boolean | null>(null);

// Whether the scene around a piece is on screen; null outside a scene.
export function useSiteScene(): boolean | null {
    return useContext(SceneContext);
}

type SiteMotionSceneProps = Omit<ComponentProps<'div'>, 'ref'> & {
    // Off for a scene that is hidden under another one: nothing in it moves.
    isShown?: boolean;
};

// A picture made of several moving pieces. Its loops start and stop together, so they keep their timing.
export function SiteMotion({ children, isShown = true, ...props }: SiteMotionSceneProps) {
    const ref = useRef<HTMLDivElement>(null);
    const isOnScreen = useSiteOnScreen(ref);

    return (
        <div {...props} ref={ref}>
            <SceneContext.Provider value={isOnScreen && isShown}>{children}</SceneContext.Provider>
        </div>
    );
}
