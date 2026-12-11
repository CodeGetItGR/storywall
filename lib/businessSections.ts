// The business page's sections the phone bar's ☰ jumps to (KAN-320), in the page's order on phones. Each points at
// the element the page gives that id; a section the page doesn't draw right now is left out of the list.
export const BUSINESS_SECTIONS = [
    { key: 'events', targetId: 'business-events-title' },
    { key: 'inEvent', targetId: 'business-in-event-title' },
    { key: 'services', targetId: 'business-services-title' },
    { key: 'contact', targetId: 'business-contact' },
] as const;

export type BusinessSectionKey = (typeof BUSINESS_SECTIONS)[number]['key'];

// The sections the page draws now, from what is in the document.
export function drawnBusinessSections(doc: Pick<Document, 'getElementById'>): BusinessSectionKey[] {
    return BUSINESS_SECTIONS.filter((section) => doc.getElementById(section.targetId) !== null).map((section) => section.key);
}

// Scrolls the page to a section: its whole block, not just its heading.
export function scrollToBusinessSection(key: BusinessSectionKey, doc: Pick<Document, 'getElementById'> = document) {
    const section = BUSINESS_SECTIONS.find((item) => item.key === key);
    const target = section ? doc.getElementById(section.targetId) : null;
    if (!target) return;
    (target.closest('section') ?? target).scrollIntoView({ behavior: 'smooth', block: 'start' });
}
