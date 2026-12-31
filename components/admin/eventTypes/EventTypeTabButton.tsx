'use client';

import type { EventTypeTab } from '@/lib/adminEventTypesRouting';
import { cn } from '@/lib/utils';

export function EventTypeTabButton({
    tab,
    isOpen,
    name,
    hint,
    onSelectAction,
}: {
    tab: EventTypeTab;
    isOpen: boolean;
    name: string;
    hint: string;
    onSelectAction: (tab: EventTypeTab) => void;
}) {
    function handleClick() {
        onSelectAction(tab);
    }

    return (
        <button
            id={`event-type-tab-${tab}`}
            type="button"
            role="tab"
            aria-selected={isOpen}
            aria-controls="event-type-panel"
            tabIndex={isOpen ? 0 : -1}
            onClick={handleClick}
            className={cn(
                'shrink-0 border-b-[3px] px-0.5 pt-2.5 pb-2.5 text-left whitespace-nowrap',
                isOpen ? 'border-primary text-ink' : 'border-transparent text-ink-muted hover:text-ink',
            )}
        >
            <span className={cn('block', isOpen ? 'font-bold' : 'font-medium')}>{name}</span>
            <span className="hidden text-[12.5px] text-ink-muted md:block">{hint}</span>
        </button>
    );
}
