'use client';

import { Check } from 'lucide-react';

import { OpeningBoundary } from '@/components/openings/OpeningBoundary';
import { InvitationCopy } from '@/components/openings/parts/InvitationCopy';
import type { OpeningComponent, OpeningWords } from '@/lib/openings/opening';
import type { OpeningLook } from '@/lib/openings/openingLook';
import type { OpeningChoice } from '@/lib/openings/openings';
import { cn } from '@/lib/utils';

// The phone a card shows, made small by --still.
const PHONE = { width: 360, height: 640 };
const STILL = { width: `calc(${PHONE.width}px * var(--still))`, height: `calc(${PHONE.height}px * var(--still))` };
const nothing = () => undefined;

type FeedOpeningCardProps = {
    choice: OpeningChoice;
    label: string;
    selected: boolean;
    disabled: boolean;
    look: OpeningLook;
    words: OpeningWords;
    // Null for "No opening", and until the opening has loaded.
    Component: OpeningComponent | null;
    onPick: (choice: OpeningChoice) => void;
};

// One radio of the openings: the opening itself, closed, in the event's own colours, over the invitation. "Disabled" is
// aria-disabled, as on the theme cards, so the focus stays where it is.
export function FeedOpeningCard({ choice, label, selected, disabled, look, words, Component, onPick }: FeedOpeningCardProps) {
    function handleClick() {
        onPick(choice);
    }

    return (
        <button
            type="button"
            role="radio"
            aria-label={label}
            aria-checked={selected}
            aria-disabled={disabled}
            tabIndex={selected ? 0 : -1}
            data-radio-id={choice}
            onClick={handleClick}
            className={cn(
                'flex min-w-0 flex-col gap-1 rounded-xl bg-white p-1 pb-1.5 transition aria-disabled:cursor-not-allowed',
                // The picked card holds the focus, so the keyboard's ring stands apart from the picked one.
                'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white',
                selected ? 'ring-2 ring-primary' : 'ring-1 ring-border hover:ring-primary/40',
                disabled && !selected && 'opacity-60',
            )}
        >
            {/* Picture */}
            {/* Just short of opaque: the frosted glass gets past rounded corners alone. */}
            <span aria-hidden="true" className="relative block overflow-hidden rounded-lg opacity-[0.999]" style={STILL}>
                {/* A picture doesn't move: the wax seal doesn't beat here. */}
                <span inert className="absolute top-0 left-0 block origin-top-left scale-(--still) **:[.opening-beats]:animate-none!" style={PHONE}>
                    <InvitationCopy look={look} size={PHONE} middle={PHONE.height * 0.44} title={words.title} date={words.date} />
                    {/* One that throws leaves its card without the picture, not the host without their edits */}
                    {Component && (
                        <OpeningBoundary onFail={nothing}>
                            <Component {...words} look={look} size={PHONE} hint={null} tap={null} onEnd={nothing} />
                        </OpeningBoundary>
                    )}
                </span>
                {selected && (
                    <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white">
                        <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                )}
            </span>
            {/* Name, as wide as the card */}
            <span
                className="-mx-1 text-center text-xs/tight text-balance text-ink-muted lg:text-[11px]/tight"
                style={{ width: `calc(${STILL.width} + 0.5rem)` }}
            >
                {label}
            </span>
        </button>
    );
}
