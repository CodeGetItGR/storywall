'use client';

import { useScrollButtons } from '@/hooks/useScrollButtons';

type ScrollButtonsProps = {
    // What each button is called. The arrows are only drawn.
    previous: string;
    next: string;
};

// For whoever has a mouse: moves the row of its own section (data-scroll) one item back or on. Gone when all of it shows.
// One at its end says that it is off and stays a button: "disabled" would take the keyboard's focus away from it.
export function ScrollButtons({ previous, next }: ScrollButtonsProps) {
    const { place, ends, toSay, goBack, goOn } = useScrollButtons<HTMLDivElement>();
    const isNeeded = !ends || ends.before || ends.after;
    const arrows = [
        { arrow: '‹', label: previous, isOff: !ends?.before, onClick: goBack },
        { arrow: '›', label: next, isOff: !ends?.after, onClick: goOn },
    ];
    return (
        <div ref={place} className="dz_buttons">
            {isNeeded &&
                arrows.map(({ arrow, label, isOff, onClick }) => (
                    <button
                        key={arrow}
                        type="button"
                        data-part="button"
                        className="dz_button"
                        aria-label={label}
                        aria-disabled={isOff}
                        onClick={isOff ? undefined : onClick}
                    >
                        <span aria-hidden>{arrow}</span>
                    </button>
                ))}
            {/* What came into view, for whoever hears the page */}
            <span role="status" className="dz_sr">
                {toSay}
            </span>
        </div>
    );
}
