export const EVENT_TYPE_TABS = ['prices', 'modules'] as const;
export type EventTypeTab = (typeof EVENT_TYPE_TABS)[number];
// `key` null: the list.
export type EventTypesView = { key: string | null; tab: EventTypeTab };

export const EVENT_TYPES_HASH_ROOT = '#event-types';
const LIST: EventTypesView = { key: null, tab: EVENT_TYPE_TABS[0] };

export function isEventTypesHash(hash: string): boolean {
    return hash === EVENT_TYPES_HASH_ROOT || hash.startsWith(`${EVENT_TYPES_HASH_ROOT}/`);
}

// `#event-types/WEDDING/prices`. An unknown tab opens the first one.
export function parseEventTypesHash(hash: string): EventTypesView {
    if (!isEventTypesHash(hash)) return LIST;
    const [key, tab] = hash.slice(EVENT_TYPES_HASH_ROOT.length + 1).split('/');
    if (!key) return LIST;
    try {
        return { key: decodeURIComponent(key), tab: EVENT_TYPE_TABS.find((known) => known === tab) ?? EVENT_TYPE_TABS[0] };
    } catch {
        return LIST;
    }
}

export function formatEventTypesHash({ key, tab }: EventTypesView): string {
    return key ? `${EVENT_TYPES_HASH_ROOT}/${encodeURIComponent(key)}/${tab}` : EVENT_TYPES_HASH_ROOT;
}
