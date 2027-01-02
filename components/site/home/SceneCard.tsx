import type { ReactNode } from 'react';

import { SceneMove } from '@/components/site/home/ScenePieces';
import type { SiteMove } from '@/lib/site/motion/types';

type SceneCardProps = {
    // Its middle and its width, in percent of the scene.
    at: readonly [centreX: number, centreY: number, width: number];
    children: ReactNode;
    loop: SiteMove;
    pop: SiteMove;
    tilt: number;
};

// A small tilted card with words, standing in a scene. The page's own text already says it, so screen readers skip it.
export function SceneCard({ at: [x, y, width], children, loop, pop, tilt }: SceneCardProps) {
    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute block -translate-1/2 text-left"
            style={{ left: `${x}%`, top: `${y}%`, width: `${width}%` }}
        >
            <SceneMove loop={loop} pop={pop}>
                <div style={{ transform: `rotate(${tilt}deg)` }}>{children}</div>
            </SceneMove>
        </span>
    );
}
