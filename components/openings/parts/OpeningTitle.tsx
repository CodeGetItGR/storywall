import type { CSSProperties } from 'react';

import type { Size } from '@/lib/openings/opening';
import { titleLines } from '@/lib/openings/openingNames';
import { TITLE_LINE, titleSize } from '@/lib/openings/titleSize';
import { cn } from '@/lib/utils';

type OpeningTitleProps = {
    title: string;
    // A couple's names one over the other.
    stacked: boolean;
    // The size it has when it fits the box.
    size: number;
    box: Size;
    font: string;
    className?: string;
    style?: CSSProperties;
};

// The event's title in the theme's title font, as big as its place allows.
export function OpeningTitle({ title, stacked, size, box, font, className, style }: OpeningTitleProps) {
    const lines = titleLines(title, stacked);

    return (
        <div
            className={cn('text-center wrap-anywhere', className)}
            style={{ fontFamily: font, fontSize: titleSize(lines, size, box), lineHeight: TITLE_LINE, ...style }}
        >
            {lines.map((line, index) => (
                // The "&" between two names is smaller.
                <span key={index} className={cn('block', lines.length === 3 && index === 1 && 'text-[0.7em]')}>
                    {line}
                </span>
            ))}
        </div>
    );
}
