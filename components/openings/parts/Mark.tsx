import type { SealMark } from '@/lib/openings/openingNames';

const HEART = 'M50 67C36 57 32 50 34 43c2-7 12-8 16 0 4-8 14-7 16 0 2 7-2 14-16 24Z';
const STAR = 'M50 33 54.7 43.5 66.2 44.7 57.6 52.5 60 63.8 50 58 40 63.8 42.4 52.5 33.8 44.7 45.3 43.5Z';

type MarkProps = { mark: SealMark; font: string; fill: string; x?: number; y?: number };

// The couple's initials, a heart or a star, in the middle of a 100 by 100 drawing.
export function Mark({ mark, font, fill, x = 0, y = 0 }: MarkProps) {
    if (mark.kind !== 'initials') return <path transform={`translate(${x} ${y})`} d={mark.kind === 'heart' ? HEART : STAR} fill={fill} />;
    return (
        <text x={50 + x} y={59 + y} textAnchor="middle" fontSize={26} fill={fill} style={{ fontFamily: font }}>
            {mark.first}&amp;{mark.second}
        </text>
    );
}
