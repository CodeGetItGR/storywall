import { type InvitationDocument, MAX_SECTIONS } from '@/lib/invitation/document';
import { sameDocument } from '@/lib/invitation/drafts';
import type { InvitationSection } from '@/lib/invitation/sections';

// Someone else saved the invitation while the wizard was open: what the wizard changed goes on top of theirs. Only
// whole sections, by id; the look, the order and every other section stay as they saved them. One the wizard took out
// goes, unless they have changed it since.
// base: what the wizard's changes started from.
export function mergeSetupChanges(base: InvitationDocument, draft: InvitationDocument, latest: InvitationDocument): InvitationDocument {
    const before = new Map(base.sections.map((section) => [section.id, section]));
    const kept = new Set(draft.sections.map((section) => section.id));
    const sections: InvitationSection[] = latest.sections.filter((section) => {
        const old = before.get(section.id);
        return kept.has(section.id) || !old || !sameDocument(old, section);
    });
    draft.sections.forEach((section, index) => {
        const old = before.get(section.id);
        if (old && sameDocument(old, section)) return;
        const at = sections.findIndex((item) => item.id === section.id);
        if (at !== -1) {
            sections[at] = section;
            return;
        }
        if (sections.length >= MAX_SECTIONS) return;
        // After the section it follows in the wizard's copy, or the nearest one still there.
        const previous = draft.sections.slice(0, index).findLast((item) => sections.some((other) => other.id === item.id));
        const after = previous ? sections.findIndex((item) => item.id === previous.id) : -1;
        sections.splice(after === -1 ? sections.length : after + 1, 0, section);
    });
    return { ...latest, sections };
}
