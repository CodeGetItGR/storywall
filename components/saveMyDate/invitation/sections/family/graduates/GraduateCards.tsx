'use client';

import type { ReactNode } from 'react';

import { useGraduateCards } from '@/hooks/useGraduateCards';
import { cn } from '@/lib/utils';

type GraduateCardsProps = {
    // The section's title, which names the track for screen readers.
    label: string;
    count: number;
    // One card per graduate, each in its own place on the track.
    children: ReactNode;
};

// The Graduates cards (KAN-306): a track that swipes sideways and snaps, out to the section's edges so the next card
// peeks in, with dots under it for the cards in view. Cards that all fit sit centred.
export function GraduateCards({ label, count, children }: GraduateCardsProps) {
    const { trackRef, inView } = useGraduateCards(count);

    return (
        <div className="grad-cards">
            {/* Cards */}
            <div
                ref={trackRef}
                role="region"
                aria-label={label.trim() || undefined}
                tabIndex={0}
                className="grad-cards-track no-scrollbar flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6 pt-4 pb-8 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current [&>:first-child]:ml-auto [&>:last-child]:mr-auto"
            >
                {children}
            </div>

            {/* Dots */}
            {count > 1 && (
                <div data-graduate-dots="" aria-hidden="true" className="-mt-4 flex justify-center gap-1.5">
                    {Array.from({ length: count }, (_, index) => (
                        <span
                            key={index}
                            className={cn('h-1.5 rounded-full bg-current transition-all', inView.has(index) ? 'w-[18px] opacity-60' : 'w-1.5 opacity-25')}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
