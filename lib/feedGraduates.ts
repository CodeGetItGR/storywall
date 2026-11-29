import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationSection } from '@/lib/invitation/sections';

// A Graduation event's graduates live on the feed's cover block, where they replace the
// banner (KAN-306). Spec: docs/superpowers/specs/2026-11-29-graduates-top-design.md.

const GRADUATES_PATH = 'graduates.';

// The text styles kept under the graduates list, and the rest.
function splitGraduateStyles(textStyles: InvitationSection['textStyles']) {
    const graduates: InvitationSection['textStyles'] = {};
    const rest: InvitationSection['textStyles'] = {};
    for (const [path, style] of Object.entries(textStyles)) {
        if (path.startsWith(GRADUATES_PATH)) graduates[path] = style;
        else rest[path] = style;
    }
    return { graduates, rest };
}

// A layout saved before KAN-306 keeps the list on the Graduates section. While the cover
// has none, the list and its text styles move to the cover. Returns the same document
// when nothing moves.
export function moveSectionGraduatesToCover(document: InvitationDocument): InvitationDocument {
    const cover = document.sections.find((section) => section.type === 'feedCover');
    const old = document.sections.find((section) => section.type === 'graduates');
    if (cover?.type !== 'feedCover' || old?.type !== 'graduates') return document;
    if (!old.data.graduates || cover.data.graduates) return document;

    const { graduates: list, ...data } = old.data;
    const styles = splitGraduateStyles(old.textStyles);
    const movedCover: InvitationSection = {
        ...cover,
        data: { ...cover.data, graduates: list },
        textStyles: { ...cover.textStyles, ...styles.graduates },
    };
    const keptSection: InvitationSection = { ...old, data, textStyles: styles.rest };
    return {
        ...document,
        sections: document.sections.map((section) => (section === cover ? movedCover : section === old ? keptSection : section)),
    };
}
