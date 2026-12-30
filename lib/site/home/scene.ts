import type { HomeArtName } from '@/lib/site/home/art';
import type { SiteMove } from '@/lib/site/motion/types';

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
