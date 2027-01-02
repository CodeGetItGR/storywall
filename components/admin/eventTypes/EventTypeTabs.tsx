'use client';

import { useTranslations } from 'next-intl';
import type { KeyboardEvent } from 'react';

import { EventTypeTabButton } from '@/components/admin/eventTypes/EventTypeTabButton';
import { EVENT_TYPE_TABS, type EventTypeTab } from '@/lib/adminEventTypesRouting';

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };

export function EventTypeTabs({ tab, onSelectAction }: { tab: EventTypeTab; onSelectAction: (tab: EventTypeTab) => void }) {
    const t = useTranslations('AdminPage.eventTypesPage.tabs');

    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        const step = STEPS[event.key];
        if (!step) return;
        event.preventDefault();
        const next = EVENT_TYPE_TABS[(EVENT_TYPE_TABS.indexOf(tab) + step + EVENT_TYPE_TABS.length) % EVENT_TYPE_TABS.length];
        document.getElementById(`event-type-tab-${next}`)?.focus();
        onSelectAction(next);
    }

    return (
        <div role="tablist" onKeyDown={handleKeyDown} className="flex gap-6 overflow-x-auto border-b border-line-strong">
            {EVENT_TYPE_TABS.map((key) => (
                <EventTypeTabButton
                    key={key}
                    tab={key}
                    isOpen={key === tab}
                    name={t(`${key}.name`)}
                    hint={t(`${key}.hint`)}
                    onSelectAction={onSelectAction}
                />
            ))}
        </div>
    );
}
