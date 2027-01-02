'use client';

import { useMemo } from 'react';

import { Bow, Ribbon } from '@/components/openings/parts/Bow';
import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { OpeningTitle } from '@/components/openings/parts/OpeningTitle';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { bowLayout, bowTimeline } from '@/lib/openings/bow';
import type { OpeningProps } from '@/lib/openings/opening';
import { pageStyle } from '@/lib/openings/openingLook';

// A cover tied with a ribbon. The bow unties, the ribbon slides off and the cover lifts away.
export function BowOpening({ look, title, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => bowLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, bowTimeline);
    const { ribbon, bow, title: name } = layout;

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* Hides the page while the cover arrives */}
            <div data-part="base" className="absolute inset-0" style={pageStyle(look, size.width)} />

            <div className="opening-press absolute inset-0">
                <div className={hint ? 'opening-arrives absolute inset-0' : 'absolute inset-0'}>
                    {/* Cover: the page's own background, with the title */}
                    <div data-part="cover" className="absolute inset-0 shadow-[0_10px_30px_#0005]" style={pageStyle(look, size.width)}>
                        <OpeningTitle
                            title={title}
                            stacked={size.height > size.width}
                            size={name.size}
                            box={name}
                            font={look.titleFont}
                            className="absolute inset-x-[6%] -translate-y-1/2"
                            style={{
                                top: name.top,
                                color: look.pageInk,
                                textShadow: look.pageGlow
                                    ? `0 0 3px ${look.pageGlow}, 0 0 12px ${look.pageGlow}, 0 0 28px ${look.pageGlow}`
                                    : undefined,
                            }}
                        />
                    </div>

                    {/* Ribbon, in two halves that slide apart */}
                    <Ribbon look={look} part="ribbonLeft" className="left-0" top={ribbon.top} width={ribbon.width} />
                    <Ribbon look={look} part="ribbonRight" className="right-0" top={ribbon.top} width={ribbon.width} />

                    {/* Bow */}
                    <div className="opening-picture absolute left-1/2 -translate-1/2" style={{ top: ribbon.top, width: bow, height: bow }}>
                        <Bow look={look} />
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
