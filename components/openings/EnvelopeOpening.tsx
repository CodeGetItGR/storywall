'use client';

import { useMemo } from 'react';

import { EnvelopeBack, EnvelopeFlap, EnvelopePocket } from '@/components/openings/parts/EnvelopeParts';
import { InvitationCopy } from '@/components/openings/parts/InvitationCopy';
import { OpeningHint } from '@/components/openings/parts/OpeningHint';
import { OpeningTitle } from '@/components/openings/parts/OpeningTitle';
import { WaxSeal } from '@/components/openings/parts/WaxSeal';
import { useOpeningTimeline } from '@/hooks/useOpeningTimeline';
import { cardAt, cardCut, envelopeLayout, envelopeTimeline } from '@/lib/openings/envelope';
import type { OpeningProps } from '@/lib/openings/opening';
import { liningOf, pageStyle } from '@/lib/openings/openingLook';

// An envelope with a wax seal. Its flap opens, a card slides out and grows into the invitation. The parts' order here is
// how they stand: the inside, the open flap, the card, the pocket over the card, then the closed flap with the seal.
export function EnvelopeOpening({ look, title, mark, date, size, hint, tap, at, onEnd }: OpeningProps) {
    const layout = useMemo(() => envelopeLayout(size), [size]);
    const ref = useOpeningTimeline({ tap, at, onEnd }, () => envelopeTimeline(layout));
    const { wide, envelope, flap, seal, title: name, card } = layout;
    const inside = cardAt(card, card.rest);
    const lining = liningOf(look, size.width);
    const { cut, radius, border } = card;
    const shade = wide ? `0 22px 40px -14px ${look.dark}88, 0 4px 10px ${look.dark}33` : undefined;

    return (
        <div ref={ref} className="absolute inset-0 overflow-hidden">
            {/* The page it lies on */}
            <div className="absolute inset-0" style={pageStyle(look, size.width)} />

            <div className="opening-press absolute inset-0">
                <div className={hint ? 'opening-arrives absolute inset-0' : 'absolute inset-0'}>
                    {/* Inside and lining */}
                    <div data-part="drops" className="opening-picture absolute" style={{ ...envelope, borderRadius: 7, boxShadow: shade }}>
                        <EnvelopeBack look={look} layout={layout} lining={lining} />
                    </div>

                    {/* Flap, open: folded away until its turn */}
                    <div
                        data-part="drops"
                        className="absolute"
                        style={{ ...envelope, top: envelope.top - flap + 1, height: flap, perspective: 1500, perspectiveOrigin: '50% 100%' }}
                    >
                        <div
                            data-part="flapBack"
                            className="opening-picture absolute inset-0 origin-bottom opacity-0"
                            style={{ transform: 'rotateX(-90deg)' }}
                        >
                            <EnvelopeFlap look={look} layout={layout} lining={lining} open />
                        </div>
                    </div>

                    {/* Card and its shadow: the invitation's own top, made small and cut to a card */}
                    <div
                        data-part="slides shadow"
                        className="absolute"
                        style={{
                            ...cut,
                            borderRadius: radius,
                            boxShadow: `0 ${10 / card.scale}px ${26 / card.scale}px ${-4 / card.scale}px ${look.dark}99, 0 0 ${3 / card.scale}px ${look.dark}55`,
                            transformOrigin: `50% ${card.origin - cut.top}px`,
                            transform: inside,
                        }}
                    />
                    <div
                        data-part="slides card"
                        className="absolute inset-0"
                        style={{ transformOrigin: `50% ${card.origin}px`, transform: inside, clipPath: cardCut(card) }}
                    >
                        <InvitationCopy look={look} size={size} middle={card.origin} title={title} date={date} />
                        <div
                            data-part="border"
                            className="absolute border opacity-45"
                            style={{
                                left: cut.left + border,
                                right: cut.right + border,
                                top: cut.top + border,
                                bottom: cut.bottom + border,
                                borderColor: look.line,
                            }}
                        />
                    </div>

                    {/* Pocket, with the title on it */}
                    <div data-part="drops" className="opening-picture absolute" style={envelope}>
                        <EnvelopePocket look={look} layout={layout} />
                        <OpeningTitle
                            title={title}
                            stacked
                            size={name.size}
                            box={name}
                            font={look.titleFont}
                            className="absolute inset-x-[6%] -translate-y-1/2"
                            style={{ top: name.top, color: look.ink }}
                        />
                    </div>

                    {/* Flap, closed, with the seal */}
                    <div data-part="drops" className="absolute" style={{ ...envelope, height: flap, perspective: 1500, perspectiveOrigin: '50% 0' }}>
                        <div data-part="flapFront" className="opening-picture absolute inset-0 origin-top">
                            <EnvelopeFlap look={look} layout={layout} />
                            <WaxSeal look={look} mark={mark} size={seal.size} left="50%" top={`${seal.top}px`} />
                        </div>
                    </div>
                </div>

                {/* Tap to open */}
                <OpeningHint look={look} top={layout.hint} className={wide ? 'shadow-sm' : undefined}>
                    {hint}
                </OpeningHint>
            </div>
        </div>
    );
}
