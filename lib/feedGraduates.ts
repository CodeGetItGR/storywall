import type { EventTypeConvention } from '@/lib/api/types';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { RenderContext } from '@/lib/invitation/render';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';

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

const NO_GRADUATES: readonly Graduate[] = [];

// How many tiles each row of the graduates top holds. Up to three share one row; more take as
// few rows of three as they need, with rows of two at the edges to even them out (or one in the
// middle, when an odd number of rows has a single row of two).
export function graduateRows(count: number): number[] {
    const n = Math.max(0, Math.floor(count));
    if (n === 0) return [];
    if (n <= 3) return [n];
    const rowCount = Math.ceil(n / 3);
    const twos = rowCount * 3 - n;
    const rows = Array.from({ length: rowCount }, () => 3);
    if (twos === 2) {
        rows[0] = 2;
        rows[rowCount - 1] = 2;
    } else if (twos === 1) {
        rows[rowCount % 2 === 1 ? (rowCount - 1) / 2 : 0] = 2;
    }
    return rows;
}

// The first letters of a graduate's first and last names, for a tile without a photo.
export function graduateInitials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '';
    const first = (word: string) => Array.from(word)[0] ?? '';
    const letters = words.length === 1 ? first(words[0]) : first(words[0]) + first(words[words.length - 1]);
    return letters.toLocaleUpperCase('el');
}

// The cover's graduates that draw something (a name or a photo), in order.
export function coverGraduates(cover: InvitationSection | undefined): readonly Graduate[] {
    if (cover?.type !== 'feedCover' || !cover.data.graduates) return NO_GRADUATES;
    return cover.data.graduates.filter((graduate) => graduate.name.trim() !== '' || graduate.photo !== undefined);
}

// Whether the graduates take the banner's place: a Graduation event with at least one.
export function showsGraduatesTop(eventType: EventTypeConvention | null | undefined, graduates: readonly Graduate[]): boolean {
    return eventType === 'GRADUATION' && graduates.length > 0;
}

// The render context of a feed: its Graduates cards read the cover's list.
export function withGraduates<C extends RenderContext>(ctx: C, cover: InvitationSection | undefined): C {
    return { ...ctx, graduates: coverGraduates(cover) };
}
