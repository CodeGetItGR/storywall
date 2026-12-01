import type { InvitationDocument } from '@/lib/invitation/document';
import type { SectionType } from '@/lib/invitation/sections';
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

// Whether the open text is a list row, so the toolbar offers words only.
export function isRowText(document: InvitationDocument, target: TextTarget | null): boolean {
    if (target?.kind !== 'field') return false;
    const section = document.sections.find((item) => item.id === target.sectionId);
    return Boolean(section && isRowTextPath(section.type, target.path));
}
