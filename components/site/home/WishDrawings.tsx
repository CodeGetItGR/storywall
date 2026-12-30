import { type CSSProperties, type ReactNode, useId } from 'react';

import { Loop } from '@/components/site/shared/motion/Loop';
import { SITE_SERIF } from '@/components/site/shared/siteStyles';
import {
    WISH_PRINT_LIGHT,
    WISH_PRINT_PAPER,
    WISH_SAVE_ARROW,
    WISH_SAVE_BADGE,
    WISH_SAVE_PAGE,
    WISH_SAVE_RING,
    WISH_SAVE_TICK,
    WISH_VOICE,
    WISH_VOICE_BARS,
    WISH_WAVE,
    WISH_WEB_PAGE,
    WISH_WEB_RING,
    WISH_WEB_ROWS,
} from '@/lib/site/home/wishScene';
import type { SiteMove } from '@/lib/site/motion/types';
import { cn } from '@/lib/utils';

// Left, top, width and height in the board's drawing, which is 843 by 1087.
type Box = readonly [x: number, y: number, width: number, height: number];
const SCENE: Box = [0, 0, 843, 1087];

type LayerProps = {
    box: Box;
    children: ReactNode;
    className?: string;
    // More layers that move along with this one.
    inside?: ReactNode;
    move: SiteMove;
    // The point it grows from.
    origin?: readonly [x: number, y: number];
    // The layer around it, when it isn't the whole scene.
    parent?: Box;
};

const share = (part: number, whole: number) => `${(part / whole) * 100}%`;

function placeIn([x, y, width, height]: Box, [px, py, pw, ph]: Box): CSSProperties {
    return { left: share(x - px, pw), top: share(y - py, ph), width: share(width, pw), height: share(height, ph) };
}

// A piece of the drawing on a layer of its own.
function Layer({ box, children, className, inside, move, origin, parent = SCENE }: LayerProps) {
    const [x, y, width, height] = box;
    return (
        <span className="absolute block" style={placeIn(box, parent)}>
            <Loop
                as="span"
                className="relative block size-full"
                move={move}
                style={origin && { transformOrigin: `${share(origin[0] - x, width)} ${share(origin[1] - y, height)}` }}
            >
                <svg className={cn('block size-full overflow-visible', className)} viewBox={box.join(' ')}>
                    {children}
                </svg>
                {inside}
            </Loop>
        </span>
    );
}

const HEART = 'c-7-5-8-10-5-12 2-2 4-1 5 1 1-2 3-3 5-1 3 2 2 7-5 12z';

const VOICE_BOX: Box = [8, 556, 142, 66];
const VOICE_BARS = [
    [54, 574.5, 13],
    [64.5, 568.5, 25],
    [75, 572, 18],
    [85.5, 566, 30],
    [96, 570.5, 21],
    [106.5, 567.5, 27],
    [117, 574, 14],
] as const;

// What happens at each of the four icons: a voice plays, a file is saved, a page is printed, a web page opens.
export function WishDrawings({ page }: { page: string }) {
    return (
        <span className="pointer-events-none absolute inset-0 z-2 block">
            <VoiceDrawing />
            <SaveDrawing />
            <PrintDrawing />
            <WebDrawing page={page} />
        </span>
    );
}

function VoiceDrawing() {
    return (
        <>
            {/* Wave */}
            <Layer box={[116, 620, 44, 106]} move={WISH_WAVE}>
                <path d="M134 630A52 52 0 0 1 134 716" fill="none" stroke="#d8161d" strokeLinecap="round" strokeWidth="6" />
            </Layer>
            {/* Voice message */}
            <Layer
                box={VOICE_BOX}
                className="drop-shadow-[0_5px_8px_rgba(90,20,20,.3)]"
                inside={VOICE_BARS.map(([x, y, height], index) => (
                    <span className="absolute block" key={x} style={placeIn([x, y, 5.5, height], VOICE_BOX)}>
                        <Loop
                            as="span"
                            className={cn('block size-full rounded-full', index < 4 ? 'bg-[#d8161d]' : 'bg-[#ff7a59]')}
                            move={WISH_VOICE_BARS[index]}
                        />
                    </span>
                ))}
                move={WISH_VOICE}
                origin={[58, 622]}
            >
                <path d="M33 556H125A25 25 0 0 1 125 606H70L56 622 54 606H33A25 25 0 0 1 33 556z" fill="#fff" />
                <path d="M27 571v20l16-10z" fill="#d8161d" />
            </Layer>
        </>
    );
}

function SaveDrawing() {
    const gradientId = useId();

    return (
        <>
            {/* Page going down */}
            <Layer box={[292, 150, 38, 50]} className="drop-shadow-[0_4px_6px_rgba(80,20,20,.35)]" move={WISH_SAVE_PAGE} origin={[311, 175]}>
                <rect fill="#fff" height="50" rx="4" stroke="#ecd5d1" strokeWidth="1.2" width="38" x="292" y="150" />
                <path d={`M311 180${HEART}`} fill="#ff5f7a" />
                <rect fill="#e9b9b3" height="3" rx="1.5" width="22" x="300" y="186" />
            </Layer>
            {/* Badge */}
            <span className="absolute block overflow-visible" style={placeIn([282, 208.5, 58, 58], SCENE)}>
                <Loop as="span" className="relative block size-full" move={WISH_SAVE_BADGE}>
                    <svg className="absolute inset-0 size-full" viewBox="282 208.5 58 58">
                        <defs>
                            <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
                                <stop offset="0" stopColor="#5de6cb" />
                                <stop offset="1" stopColor="#5fe36a" />
                            </linearGradient>
                        </defs>
                        <circle cx="311" cy="237.5" fill={`url(#${gradientId})`} r="20" />
                        <circle cx="311" cy="237.5" fill="none" r="26" stroke="#fff" strokeWidth="6" />
                    </svg>
                    <span className="absolute inset-[17.2%] block overflow-hidden rounded-full">
                        <Loop as="span" className="block size-full" move={WISH_SAVE_ARROW}>
                            <svg className="block size-full" viewBox="292 218.5 38 38">
                                <SaveStroke d="M311 227.5v18M303 238.5l8 8 8-8" />
                            </svg>
                        </Loop>
                    </span>
                    <Loop as="span" className="absolute inset-0 block" move={WISH_SAVE_TICK}>
                        <svg className="block size-full" viewBox="282 208.5 58 58">
                            <SaveStroke d="M302 238l6.5 6.5 12-13" />
                        </svg>
                    </Loop>
                    <Loop as="span" className="absolute inset-0 block" move={WISH_SAVE_RING}>
                        <svg className="block size-full" viewBox="282 208.5 58 58">
                            <circle cx="311" cy="237.5" fill="none" r="26" stroke="#22b86a" strokeWidth="6" />
                        </svg>
                    </Loop>
                </Loop>
            </span>
        </>
    );
}

function SaveStroke({ d }: { d: string }) {
    return <path d={d} fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5" />;
}

function PrintDrawing() {
    return (
        <>
            {/* Paper, seen only below the printer's slot */}
            <span className="absolute block overflow-hidden" style={placeIn([513, 363, 50, 110], SCENE)}>
                <Loop as="span" className="block w-full" move={WISH_PRINT_PAPER}>
                    <svg className="block w-full" viewBox="513 363 50 72">
                        <rect fill="#fff" height="70" rx="3.5" stroke="#e3d3cf" strokeWidth="1.2" width="44" x="515.7" y="363" />
                        <path d="M537.7 388c-8-5-9-11-5-13.5 2-1.7 4-.8 5 1.7 1-2.5 3-3.4 5-1.7 4 2.5 3 8.5-5 13.5z" fill="#ff5f7a" />
                        <rect fill="#d8161d" height="3.6" rx="1.8" width="30" x="522.7" y="396" />
                        <rect fill="#e9b9b3" height="3.6" rx="1.8" width="24" x="525.7" y="405" />
                        <rect fill="#e9b9b3" height="3.6" rx="1.8" width="28" x="523.7" y="413" />
                        <rect fill="#e9b9b3" height="3.6" rx="1.8" width="18" x="528.7" y="421" />
                    </svg>
                </Loop>
            </span>
            {/* Light */}
            <Layer box={[563.7, 345.2, 7.6, 7.6]} move={WISH_PRINT_LIGHT}>
                <circle cx="567.5" cy="349" fill="#3fe08a" r="3.8" />
            </Layer>
        </>
    );
}

const WEB_BOX: Box = [566, 632, 206, 126];
const WEB_ROWS = [
    ['#0fa3a3', '#dff7f3', 118],
    ['#f2743a', '#fff2d6', 96],
] as const;

function WebDrawing({ page }: { page: string }) {
    return (
        <>
            {/* Ring */}
            <Layer box={[638, 799, 46, 46]} move={WISH_WEB_RING}>
                <circle cx="661" cy="822" fill="none" r="20" stroke="#19c9ab" strokeWidth="5" />
            </Layer>
            {/* Page, with its two rows */}
            <Layer
                box={WEB_BOX}
                className="drop-shadow-[0_10px_16px_rgba(90,30,30,.35)]"
                inside={WISH_WEB_ROWS.map((move, index) => {
                    const [dark, light, length] = WEB_ROWS[index];
                    const y = 714 + index * 20;
                    return (
                        <Layer box={[580, y, 178, 15]} key={dark} move={move} parent={WEB_BOX}>
                            <rect fill={light} height="15" rx="7.5" width="178" x="580" y={y} />
                            <circle cx="589" cy={y + 7.5} fill={dark} r="5" />
                            <rect fill={dark} height="4" opacity=".55" rx="2" width={length} x="600" y={y + 5.5} />
                        </Layer>
                    );
                })}
                move={WISH_WEB_PAGE}
                origin={[652, 795]}
            >
                <rect fill="#fff" height="126" rx="12" width="206" x="566" y="632" />
                <path d="M566 657V644A12 12 0 0 1 578 632H760A12 12 0 0 1 772 644V657z" fill="#f4ebe8" />
                <circle cx="580" cy="644.5" fill="#ff6b60" r="3.6" />
                <circle cx="591" cy="644.5" fill="#ffc04a" r="3.6" />
                <circle cx="602" cy="644.5" fill="#4fd08a" r="3.6" />
                <rect fill="#fff" height="12" rx="6" width="142" x="618" y="638.5" />
                <path d="M669 685c-10-7-11-14-6-17 3-2 5-1 6 2 1-3 3-4 6-2 5 3 4 10-6 17z" fill="#ff5f7a" />
                <text className={SITE_SERIF} fill="#1b1a1d" fontSize="15" textAnchor="middle" x="669" y="704">
                    {page}
                </text>
            </Layer>
        </>
    );
}
