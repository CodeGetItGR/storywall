// The wishbook's query keys and page size. Here, not in the hook, so a server page can seed them.
export const WISHBOOK_PAGE_SIZE = 20;
export const wishbookKeys = {
    list: (eventId: string) => ['events', eventId, 'wishbook'] as const,
    count: (eventId: string) => ['events', eventId, 'wishbook', 'count'] as const,
    // Under the list key on purpose: invalidating the list (a write, a delete) refreshes this too.
    mine: (eventId: string) => ['events', eventId, 'wishbook', 'mine'] as const,
};
