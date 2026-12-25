'use client';

import { useMemo } from 'react';

import { Mark } from '@/components/openings/parts/Mark';
import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { glassLayout, glassTimeline } from '@/lib/openings/glass';
import type { OpeningProps } from '@/lib/openings/opening';
import { pageStyle } from '@/lib/openings/openingLook';
import { cn } from '@/lib/utils';

// Frosted glass over the invitation itself. It clears from the spot the guest tapped. Each thing it draws is marked to be
// faded by itself when it is skipped (fadeAway).
export function GlassOpening({ look, mark, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => glassLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, () => glassTimeline(layout, tap ?? { x: size.width / 2, y: size.height / 2 }));

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* Frosted glass */}
            <div data-part="glass" data-fades="" className="opening-frost absolute inset-0" />

            {/* Hides the page while the glass arrives. Over the glass, not around it: see .opening-frost */}
            <div data-fades="" className={cn('absolute inset-0 opacity-0', hint && 'opening-uncovers')} style={pageStyle(look, size.width)} />

            {/* Initials, heart or star */}
            <div
                data-part="mark"
                data-fades=""
                className="opening-picture absolute top-1/2 left-1/2 -translate-1/2"
                style={{ width: layout.mark, height: layout.mark }}
            >
                <svg viewBox="0 0 100 100">
                    <Mark mark={mark} font={look.titleFont} fill={look.glassInk} />
                </svg>
            </div>

            {/* Tap to open */}
            <div data-fades="">
                <OpeningHint look={look} top={layout.hint} className="shadow-sm">
                    {hint}
                </OpeningHint>
            </div>
        </div>
    );
}
