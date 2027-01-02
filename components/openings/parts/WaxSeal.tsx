import { useId } from 'react';

import { Mark } from '@/components/openings/parts/Mark';
import { mixColors } from '@/lib/contrast';
import type { OpeningLook } from '@/lib/openings/openingLook';
import type { SealMark } from '@/lib/openings/openingNames';

// The wax's uneven edge: a circle through these radii.
const RADII = [46, 48, 45, 47.5, 49, 46, 44.5, 48, 47, 45.5, 48.5, 46.5];

function waxEdge(): string {
    const points = RADII.map((radius, index) => {
        const angle = (index / RADII.length) * Math.PI * 2;
        return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)];
    });
    const at = (index: number) => points[(index + points.length) % points.length];
    const middle = (index: number) => [0, 1].map((axis) => ((at(index)[axis] + at(index + 1)[axis]) / 2).toFixed(1)).join(' ');
    const curves = points.map(([x, y], index) => `Q${x.toFixed(1)} ${y.toFixed(1)} ${middle(index)}`);
    return `M${middle(-1)}${curves.join('')}Z`;
}

const WAX = waxEdge();

type WaxSealProps = { look: OpeningLook; mark: SealMark; size: number; left: string; top: string };

// The seal, with its middle at left and top. It beats while it waits for a tap.
export function WaxSeal({ look, mark, size, left, top }: WaxSealProps) {
    const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
    const wax = look.seal;
    const light = mixColors(wax, '#FFFFFF', 0.42);
    const shade = mixColors(wax, '#1D0D05', 0.42);

    return (
        <div data-part="seal" className="opening-picture absolute -translate-1/2" style={{ left, top, width: size, height: size }}>
            <div className="opening-beats size-full">
                <svg viewBox="0 0 100 100">
                    <defs>
                        <radialGradient id={`${id}wax`} cx=".34" cy=".28" r=".85">
                            <stop stopColor={light} />
                            <stop offset=".45" stopColor={wax} />
                            <stop offset="1" stopColor={shade} />
                        </radialGradient>
                        <radialGradient id={`${id}face`} cx=".68" cy=".74" r=".9">
                            <stop stopColor={mixColors(wax, '#FFFFFF', 0.2)} />
                            <stop offset=".6" stopColor={wax} />
                            <stop offset="1" stopColor={mixColors(wax, '#1D0D05', 0.25)} />
                        </radialGradient>
                    </defs>
                    {/* Shadow, wax and the pressed face */}
                    <path d={WAX} transform="translate(1.5 4)" opacity=".2" />
                    <path d={WAX} fill={`url(#${id}wax)`} />
                    <circle cx="50" cy="50" r="34" fill={`url(#${id}face)`} />
                    <path d="M50 16a34 34 0 0 0-34 34" fill="none" stroke={shade} strokeOpacity=".7" strokeWidth="1.6" />
                    <path d="M50 84a34 34 0 0 0 34-34" fill="none" stroke={light} strokeWidth="1.6" />
                    {/* Initials, heart or star, pressed into it */}
                    <Mark mark={mark} font={look.titleFont} fill={shade} x={0.9} y={1.2} />
                    <Mark mark={mark} font={look.titleFont} fill={mixColors(wax, '#FFFFFF', 0.72)} />
                </svg>
            </div>
        </div>
    );
}
