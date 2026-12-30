import type { ReactNode } from 'react';

import { SceneArt } from '@/components/site/home/SceneArt';
import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import type { ScenePiece } from '@/lib/site/home/scene';
import type { SiteMove } from '@/lib/site/motion/types';

type SceneMoveProps = { children: ReactNode; loop?: SiteMove; origin?: string; pop?: SiteMove };

// Comes in once, then keeps moving. Either one can be missing.
export function SceneMove({ children, loop, origin, pop }: SceneMoveProps) {
    const style = origin ? { transformOrigin: origin } : undefined;
    const looping = loop ? (
        <Loop as="span" className="block" move={loop} style={style}>
            {children}
        </Loop>
    ) : (
        children
    );
    return pop ? (
        <Appear as="span" className="block" move={pop} style={style}>
            {looping}
        </Appear>
    ) : (
        looping
    );
}

// The drawings of a scene, each at its own place. Draw them before the phone to have them behind it.
export function ScenePieces({ eager, pieces }: { eager?: boolean; pieces: readonly ScenePiece[] }) {
    return pieces.map(({ art, at: [left, top, width], ...move }) => (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute block"
            key={art}
            style={{ left: `${left}%`, top: `${top}%`, width: `${width}%` }}
        >
            <SceneMove {...move}>
                <SceneArt art={art} eager={eager} />
            </SceneMove>
        </span>
    ));
}
