import type { InvitationDocument } from '@/lib/invitation/document';
import { MAX_SHORT_TEXT, MAX_TEXT } from '@/lib/invitation/primitives';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';
import type { TextTarget } from '@/lib/invitation/textEditing';

// Lists whose rows take their look from the section's style group (faqStyle, programStyle), so every row matches.
// Their texts are typed on the page with a words-only toolbar (KAN-326). The cover's graduates join in a later PR.
const ROW_LISTS: Partial<Record<SectionType, string>> = { faq: 'items', program: 'items', programIcons: 'items' };

// A row's text: `<list>.<item id>.<field>`.
export function isRowTextPath(type: SectionType, path: string): boolean {
    const list = ROW_LISTS[type];
    const parts = path.split('.');
    return Boolean(list) && parts.length === 3 && parts[0] === list;
}

// A schedule time is a short text in the format (shortTextSchema); typing on the page must not go past it.
export function rowTextMax(type: SectionType, path: string): number {
    return (type === 'program' || type === 'programIcons') && isRowTextPath(type, path) && path.endsWith('.time') ? MAX_SHORT_TEXT : MAX_TEXT;
}

// Whether the open text is a list row, so the toolbar offers words only. hasOwnLook: a design made of files draws the section
// (KAN-363), where a row is a text like any other and there is no style group.
export function isRowText(document: InvitationDocument, target: TextTarget | null, hasOwnLook?: (section: InvitationSection) => boolean): boolean {
    if (target?.kind !== 'field') return false;
    const section = document.sections.find((item) => item.id === target.sectionId);
    return Boolean(section && isRowTextPath(section.type, target.path) && !hasOwnLook?.(section));
}
