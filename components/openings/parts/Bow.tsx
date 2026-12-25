import { useId } from 'react';

import { mixColors } from '@/lib/contrast';
import type { OpeningLook } from '@/lib/openings/openingLook';
import { cn } from '@/lib/utils';

// The ribbon's satin, from the theme's line colour.
function satin({ line, dark }: OpeningLook) {
    const ribbon = mixColors(line, '#FFFFFF', 0.12);
    return { ribbon, light: mixColors(ribbon, '#FFFFFF', 0.55), shade: mixColors(ribbon, dark, 0.5), deep: mixColors(ribbon, dark, 0.85) };
}

type RibbonProps = { look: OpeningLook; part: string; className: string; top: number; width: number };

// Half of the ribbon across the screen, with its middle at top.
export function Ribbon({ look, part, className, top, width }: RibbonProps) {
    const { ribbon, light, shade } = satin(look);
    return (
        <div
            data-part={part}
            className={cn('absolute w-1/2', className)}
            style={{
                top: top - width / 2,
                height: width,
                background: `linear-gradient(${shade}, ${ribbon} 22%, ${light} 46%, ${ribbon} 74%, ${shade})`,
                boxShadow: `0 5px 10px -3px ${look.dark}66`,
            }}
        />
    );
}

type Fills = { loop: string; tail: string; shade: string; deep: string };

function Loop({ fills }: { fills: Fills }) {
    return (
        <>
            <path d="M2-9C-26-52-92-70-112-42C-126-20-112 24-88 31C-60 38-22 18 2 10Z" fill={fills.loop} />
            <path d="M-24-3C-48-33-86-46-97-30C-104-14-96 10-82 14C-62 18-42 8-24 3Z" fill={fills.deep} />
            <path d="M-24-3C-48-33-86-46-97-30C-99-25-99-20-98-14C-82-22-50-14-24-3Z" fill={fills.shade} />
            <path d="M-4-7C-34-42-78-56-98-46M-6 7C-36 20-62 26-82 24" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" />
        </>
    );
}

function Tail({ fills }: { fills: Fills }) {
    return (
        <>
            <path d="M-7 4C-20 36-40 66-70 100L-47 103L-39 124C-16 84 0 44 8 8Z" fill={fills.tail} />
            <path d="M-1 10C-12 44-30 78-52 104" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="1.4" />
        </>
    );
}

// The bow: two tails, two loops and the knot, each a part that moves by itself around the bow's middle.
export function Bow({ look }: { look: OpeningLook }) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const { ribbon, light, shade, deep } = satin(look);
    const fills = { loop: `url(#${id}loop)`, tail: `url(#${id}tail)`, shade, deep };
    const shine = (
        <>
            <stop stopColor={shade} />
            <stop offset=".3" stopColor={ribbon} />
            <stop offset=".52" stopColor={light} />
            <stop offset=".78" stopColor={ribbon} />
            <stop offset="1" stopColor={shade} />
        </>
    );

    return (
        <svg viewBox="-130 -130 260 260">
            <defs>
                <linearGradient id={`${id}loop`} x1=".2" y1="0" x2=".5" y2="1">
                    {shine}
                </linearGradient>
                <linearGradient id={`${id}tail`} x1="0" y1=".3" x2="1" y2=".6">
                    {shine}
                </linearGradient>
                <linearGradient id={`${id}knot`} x2="1" y2=".25">
                    {shine}
                </linearGradient>
            </defs>
            {/* Tails */}
            <g data-part="tailLeft">
                <Tail fills={fills} />
            </g>
            <g data-part="tailRight">
                <g transform="scale(-1 1)">
                    <Tail fills={fills} />
                </g>
            </g>
            {/* Loops */}
            <g data-part="loopLeft">
                <Loop fills={fills} />
            </g>
            <g data-part="loopRight">
                <g transform="scale(-1 1)">
                    <Loop fills={fills} />
                </g>
            </g>
            {/* Knot */}
            <g data-part="knot">
                <path d="M-17-15Q0-21 17-15Q23 0 17 17Q0 23-17 17Q-23 0-17-15Z" fill={`url(#${id}knot)`} />
                <path d="M-9-14Q-13 0-8 16M6-15Q11 1 7 16" fill="none" stroke={deep} strokeOpacity=".5" strokeWidth="1.3" />
            </g>
        </svg>
    );
}
