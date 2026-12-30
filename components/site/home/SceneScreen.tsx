'use client';

import { getImageProps } from 'next/image';
import { useRef } from 'react';

import type { SiteScreen } from '@/components/site/shared/SitePhone';
import { useSiteNearScreen } from '@/hooks/useSiteNearScreen';
import { SCENE_PICTURE, scenePicture } from '@/lib/site/home/scene';
import { cn } from '@/lib/utils';

type SceneScreenProps = { className?: string; eager?: boolean; screen: SiteScreen };

// The one file every visitor gets: 640px, sharp on the densest phone.
const FILE_WIDTH = 320;

// An app screen drawn a second time, over a phone that already shows and names it: decoration, so a background.
export function SceneScreen({ className, eager = false, screen: { src, width, height } }: SceneScreenProps) {
    const ref = useRef<HTMLDivElement>(null);
    const isNear = useSiteNearScreen(ref, !eager);
    const file = getImageProps({ alt: '', src, width: FILE_WIDTH, height: Math.round((FILE_WIDTH * height) / width) }).props.src;

    return (
        <div
            aria-hidden="true"
            className={cn(SCENE_PICTURE, className)}
            data-loaded={eager || isNear || undefined}
            ref={ref}
            style={scenePicture(file, width, height)}
        />
    );
}
