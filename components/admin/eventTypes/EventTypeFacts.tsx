'use client';

import { useTranslations } from 'next-intl';

import type { EventTypeTab } from '@/lib/adminEventTypesRouting';

const FACTS = { prices: ['showsIn', 'affects'], modules: ['on', 'off'] } as const satisfies Record<EventTypeTab, readonly string[]>;

// What the open tab is about: where it shows on the site, and which events it reaches.
export function EventTypeFacts({ tab }: { tab: EventTypeTab }) {
    const t = useTranslations('AdminPage.eventTypesPage');

    return (
        <div className="text-[13.5px]">
            {/* On a phone the tabs have only their names */}
            <p className="mb-1 text-sm font-semibold text-ink md:hidden">{t(`tabs.${tab}.hint`)}</p>
            <dl className="flex flex-col gap-x-7 gap-y-1 md:flex-row md:flex-wrap">
                {FACTS[tab].map((fact) => (
                    <div key={fact} className="flex gap-2">
                        <dt className="shrink-0 font-semibold text-ink">{t(`facts.${fact}`)}</dt>
                        <dd className="text-ink-muted">{t(`tabs.${tab}.${fact}` as Parameters<typeof t>[0])}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}
