'use client';

import { type CSSProperties, useId, useMemo } from 'react';

import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { WaxSeal } from '@/components/openings/parts/WaxSeal';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { mixColors } from '@/lib/contrast';
import { DOOR_PERSPECTIVE, type DoorsLayout, doorsLayout, doorsTimeline, panelPath } from '@/lib/openings/doors';
import type { OpeningProps } from '@/lib/openings/opening';
import { liningOf, type OpeningLook } from '@/lib/openings/openingLook';

type DoorProps = { look: OpeningLook; layout: DoorsLayout; side: 'left' | 'right' };

// One door: its paper with the theme's picture faintly on it, and two raised panels.
function Door({ look, layout, side }: DoorProps) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const { half, screen, panels } = layout;
    const left = side === 'left';
    const from = left ? 0 : half;
    const picture = liningOf(look, screen.width);
    const edge = { stroke: look.dark, fill: 'none' };
    const light = { stroke: '#fff', fill: 'none' };

    return (
        <svg viewBox={`${from} 0 ${half} ${screen.height}`} preserveAspectRatio="none" style={{ overflow: 'hidden' }}>
            <defs>
                <linearGradient id={`${id}shade`} x1={left ? 0 : 1} x2={left ? 1 : 0}>
                    <stop stopColor={mixColors(look.paper, look.side, 0.5)} />
                    <stop offset=".12" stopColor={look.low} />
                    <stop offset=".86" stopColor={look.paper} />
                    <stop offset="1" stopColor={mixColors(look.side, look.dark, 0.16)} />
                </linearGradient>
            </defs>
            <rect width={screen.width} height={screen.height} fill={look.paper} />
            {picture && <image href={picture} width={screen.width} height={screen.height} preserveAspectRatio="xMidYMid slice" opacity=".5" />}
            <rect x={from} width={half} height={screen.height} fill={`url(#${id}shade)`} opacity=".62" />
            {/* Panels, each a double line in shade and light */}
            {panels[side].map((panel) => (
                <g key={panel.y}>
                    <path d={panelPath(panel, 0)} fill={look.dark} fillOpacity=".05" stroke={look.dark} strokeOpacity=".35" strokeWidth="1.4" />
                    <path d={panelPath(panel, 0)} transform="translate(1.6 1.8)" {...light} strokeOpacity=".85" strokeWidth="1.4" />
                    <path d={panelPath(panel, 9)} {...edge} strokeOpacity=".22" />
                    <path d={panelPath(panel, 9)} transform="translate(1.2 1.3)" {...light} strokeOpacity=".7" />
                </g>
            ))}
            {/* Where the doors meet */}
            <rect x={left ? half - 1 : half} width="1" height={screen.height} fillOpacity=".27" />
        </svg>
    );
}

const hinge = (side: 'left' | 'right', half: number): CSSProperties => ({
    [side]: 0,
    width: half,
    perspective: DOOR_PERSPECTIVE,
    perspectiveOrigin: side === 'left' ? '100% 50%' : '0 50%',
});

// Two panelled doors with the seal between them. They swing open onto the invitation itself.
export function DoorsOpening({ look, mark, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => doorsLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, () => doorsTimeline(layout));
    const { half } = layout;

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* Light behind them: hides the page until they open */}
            <div data-part="light" className="absolute inset-0" style={{ background: look.low }} />

            <div className="opening-press absolute inset-0">
                <div className={hint ? 'opening-arrives absolute inset-0' : 'absolute inset-0'}>
                    {/* Left door */}
                    <div className="absolute inset-y-0" style={hinge('left', half)}>
                        <div data-part="doorLeft" className="opening-picture absolute inset-0 origin-left backface-hidden">
                            <Door look={look} layout={layout} side="left" />
                        </div>
                    </div>

                    {/* Right door, which carries the seal */}
                    <div className="absolute inset-y-0" style={hinge('right', half)}>
                        <div data-part="doorRight" className="opening-picture absolute inset-0 origin-right backface-hidden">
                            <Door look={look} layout={layout} side="right" />
                            <WaxSeal look={look} mark={mark} size={layout.seal} left="0" top="50%" />
                        </div>
                    </div>
                </div>

                {/* Tap to open */}
                <OpeningHint look={look} top={layout.hint} className="shadow-sm">
                    {hint}
                </OpeningHint>
            </div>
        </div>
    );
}
