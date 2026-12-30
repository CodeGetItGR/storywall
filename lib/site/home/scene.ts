import type { CSSProperties } from 'react';

import type { HomeArtName } from '@/lib/site/home/art';
import type { SiteMove } from '@/lib/site/motion/types';

// How wide a phone in a scene is at most, so a visitor's phone fetches one small file for each screen.
export const SCENE_PHONE_SIZES = '(min-width: 901px) 200px, 39vw';

// A decoration drawn as a background. It loads once data-loaded is set, or at once where scripts are off.
export const SCENE_PICTURE =
    'pointer-events-none block w-full bg-contain bg-center bg-no-repeat select-none data-loaded:bg-(image:--picture) noscript:bg-(image:--picture)';

// Its file and shape, so its box is there before the file is.
export function scenePicture(src: string, width: number, height: number): CSSProperties {
    return { '--picture': `url("${src}")`, aspectRatio: `${width}/${height}` } as CSSProperties;
}

// One drawing of a scene. at: left, top and width, in percent of the scene, so the scene keeps its shape at any size.
export type ScenePiece = {
    art: HomeArtName;
    at: readonly [left: number, top: number, width: number];
    // How it moves the whole time it is on screen.
    loop?: SiteMove;
    // The point it grows and turns around.
    origin?: string;
    // How it comes in.
    pop?: SiteMove;
};
