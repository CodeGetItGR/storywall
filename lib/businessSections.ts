// The business page's sections the phone bar jumps to (KAN-320), in the bar's order. Each points at the element the
// page gives that id.
export const BUSINESS_SECTIONS = [
    { key: 'events', targetId: 'business-events-title' },
    { key: 'services', targetId: 'business-services-title' },
    { key: 'contact', targetId: 'business-contact' },
] as const;

export type BusinessSectionKey = (typeof BUSINESS_SECTIONS)[number]['key'];

const NONE: readonly BusinessSectionKey[] = [];

const ALL: readonly BusinessSectionKey[] = BUSINESS_SECTIONS.map((section) => section.key);

// The sections the page draws: all of them, or none while it loads, fails or the account isn't a professional's.
export function businessSectionKeys(ready: boolean): readonly BusinessSectionKey[] {
    return ready ? ALL : NONE;
}

// The page publishes the sections it draws; the phone bar, drawn by the app shell, reads them.
let current: readonly BusinessSectionKey[] = NONE;
const listeners = new Set<() => void>();

export function publishBusinessSections(keys: readonly BusinessSectionKey[]): void {
    const next = keys.length === 0 ? NONE : keys;
    if (current.join() === next.join()) return;
    current = next;
    listeners.forEach((listener) => listener());
}

export function subscribeBusinessSections(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function businessSectionsSnapshot(): readonly BusinessSectionKey[] {
    return current;
}

// Nothing is published while the server renders.
export function serverBusinessSectionsSnapshot(): readonly BusinessSectionKey[] {
    return NONE;
}

// Scrolls the page to a section: its whole block, not just its heading.
export function scrollToBusinessSection(key: BusinessSectionKey, doc: Pick<Document, 'getElementById'> = document) {
    const section = BUSINESS_SECTIONS.find((item) => item.key === key);
    const target = section ? doc.getElementById(section.targetId) : null;
    if (!target) return;
    (target.closest('section') ?? target).scrollIntoView({ behavior: 'smooth', block: 'start' });
}
