import { useId } from 'react';

import { mixColors } from '@/lib/contrast';
import type { EnvelopeLayout } from '@/lib/openings/envelope';
import type { OpeningLook } from '@/lib/openings/openingLook';

// The envelope's paper, in the theme's colours. A designer's own envelope later has the same four pieces.
// lining: the theme's picture inside, if it has one big enough.
type PieceProps = { look: OpeningLook; layout: EnvelopeLayout };
type LinedProps = PieceProps & { lining: string | null };

type Point = readonly [number, number];
const point = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const between = (from: Point, to: Point, amount: number): Point => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount];

const useSvgId = () => useId().replace(/[^a-zA-Z0-9_-]/g, '');

// The inside: the back with its lining.
export function EnvelopeBack({ look, layout, lining }: LinedProps) {
    const id = useSvgId();
    const { width, height } = layout.envelope;
    const edge = Math.min(9, width * 0.025);
    const inner = { x: edge, y: edge, width: width - 2 * edge, height: height - 2 * edge, rx: 3 };

    return (
        <svg viewBox={`0 0 ${width} ${height}`}>
            <defs>
                <clipPath id={`${id}lining`}>
                    <rect {...inner} />
                </clipPath>
                <linearGradient id={`${id}shade`} x2="0" y2="1">
                    <stop stopColor={look.dark} stopOpacity=".34" />
                    <stop offset=".45" stopColor={look.dark} stopOpacity=".06" />
                </linearGradient>
            </defs>
            <rect width={width} height={height} rx="7" fill={look.side} />
            {lining ? (
                <image href={lining} width={width} height={height} preserveAspectRatio="xMidYMin slice" clipPath={`url(#${id}lining)`} />
            ) : (
                <rect {...inner} fill={look.low} />
            )}
            <rect width={width} height={height} rx="7" fill={`url(#${id}shade)`} />
        </svg>
    );
}

// The front: the pocket the card slides out of, with the open V at its top.
export function EnvelopePocket({ look, layout }: PieceProps) {
    const id = useSvgId();
    const { width: w, height: h } = layout.envelope;
    const { dip, apex } = layout;
    const tip: Point = [w / 2, apex];
    const fold = `M0 ${h}L${point(between([0, h], tip, 0.9))}Q${point(tip)} ${point(between([w, h], tip, 0.9))}L${w} ${h}Z`;
    const inShade = mixColors(look.side, look.dark, 0.13);

    return (
        <svg viewBox={`0 0 ${w} ${h}`}>
            <defs>
                <clipPath id={`${id}shape`}>
                    <path d={`M0 0H${w}V${h - 7}Q${w} ${h} ${w - 7} ${h}H7Q0 ${h} 0 ${h - 7}Z`} />
                </clipPath>
                <linearGradient id={`${id}left`}>
                    <stop stopColor={look.paper} />
                    <stop offset="1" stopColor={inShade} />
                </linearGradient>
                <linearGradient id={`${id}right`} x1="1" x2="0">
                    <stop stopColor={look.paper} />
                    <stop offset="1" stopColor={inShade} />
                </linearGradient>
                <linearGradient id={`${id}fold`} x2="0" y2="1">
                    <stop stopColor={look.low} />
                    <stop offset="1" stopColor={mixColors(look.paper, look.side, 0.6)} />
                </linearGradient>
            </defs>
            <g clipPath={`url(#${id}shape)`}>
                {/* Side folds */}
                <path d={`M0 0L${w / 2 + 0.6} ${dip}V${h}H0Z`} fill={`url(#${id}left)`} />
                <path d={`M${w} 0L${w / 2 - 0.6} ${dip}V${h}H${w}Z`} fill={`url(#${id}right)`} />
                <path d={`M0 0L${w / 2} ${dip}L${w} 0`} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" />
                {/* Lower fold and its soft shadow */}
                {[9, 5, 2.5].map((width) => (
                    <path key={width} d={fold} fill="none" stroke={look.dark} strokeOpacity=".07" strokeWidth={width} />
                ))}
                <path d={fold} fill={`url(#${id}fold)`} stroke="#fff" strokeOpacity=".75" strokeWidth="1" />
            </g>
        </svg>
    );
}

// The flap: closed and pointing down, or open and pointing up with its lining showing.
export function EnvelopeFlap({ look, layout, lining = null, open = false }: PieceProps & Partial<LinedProps> & { open?: boolean }) {
    const id = useSvgId();
    const w = layout.envelope.width;
    const f = layout.flap;
    const [fold, end] = open ? [f, 0] : [0, f];
    const tip: Point = [w / 2, end];
    const shape = `M0 ${fold}L${point(between([0, fold], tip, 0.88))}Q${point(tip)} ${point(between([w, fold], tip, 0.88))}L${w} ${fold}Z`;

    return (
        <svg viewBox={`0 0 ${w} ${f}`}>
            <defs>
                <clipPath id={`${id}shape`}>
                    <path d={shape} />
                </clipPath>
                <linearGradient id={`${id}paper`} x2="0" y2="1">
                    <stop stopColor={open ? look.paper : mixColors(look.paper, look.side, 0.7)} />
                    <stop offset="1" stopColor={open ? look.side : look.low} />
                </linearGradient>
                <linearGradient id={`${id}shade`} x2="0" y2="1">
                    <stop offset=".55" stopOpacity="0" />
                    <stop offset="1" stopOpacity=".2" />
                </linearGradient>
            </defs>
            {/* Its shadow on the envelope */}
            {!open &&
                [13, 8, 4].map((width, index) => (
                    <path
                        key={width}
                        d={shape}
                        transform={`translate(0 ${4 - index})`}
                        fill="none"
                        stroke={look.dark}
                        strokeOpacity=".08"
                        strokeWidth={width}
                        strokeLinejoin="round"
                    />
                ))}
            <path d={shape} fill={`url(#${id}paper)`} stroke="#fff" strokeOpacity=".8" strokeWidth="1" />
            {/* Lining */}
            {open && (
                <g transform={`translate(${w * 0.035} ${f * 0.07}) scale(.93)`}>
                    <g clipPath={`url(#${id}shape)`}>
                        {lining ? (
                            <image href={lining} width={w} height={Math.max(f, w * 0.6)} preserveAspectRatio="xMidYMid slice" />
                        ) : (
                            <rect width={w} height={f} fill={look.low} />
                        )}
                        <rect width={w} height={f} fill={`url(#${id}shade)`} />
                    </g>
                </g>
            )}
        </svg>
    );
}
