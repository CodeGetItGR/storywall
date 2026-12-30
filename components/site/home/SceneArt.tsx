'use client';

import { useRef } from 'react';
import { preload } from 'react-dom';

import { useSiteNearScreen } from '@/hooks/useSiteNearScreen';
import { HOME_ART, type HomeArtName } from '@/lib/site/home/art';
import { SCENE_PICTURE, scenePicture } from '@/lib/site/home/scene';
import { cn } from '@/lib/utils';

type SceneArtProps = {
    art: HomeArtName;
    className?: string;
    // On the first screen: loads with the page.
    eager?: boolean;
    // The biggest one there: loads before the others.
    priority?: boolean;
};

// One drawing or small photo around a phone. Decoration, so it is a background: nothing for a screen reader to name.
// The files are already twice the size they are drawn at.
export function SceneArt({ art, className, eager = false, priority = false }: SceneArtProps) {
    const ref = useRef<HTMLSpanElement>(null);
    const isNear = useSiteNearScreen(ref, !eager);
    const { width, height } = HOME_ART[art];
    const src = `/site/home/${art}.webp`;
    if (priority) preload(src, { as: 'image', fetchPriority: 'high' });

    return (
        <span
            aria-hidden="true"
            className={cn(SCENE_PICTURE, className)}
            data-loaded={eager || isNear || undefined}
            ref={ref}
            style={scenePicture(src, width, height)}
        />
    );
}
