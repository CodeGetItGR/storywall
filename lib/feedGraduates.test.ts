import { describe, expect, it } from 'vitest';

import type { FeedLayoutDto } from '@/lib/api/types';
import {
    coverGraduates,
    graduateInitials,
    graduateRows,
    moveSectionGraduatesToCover,
    showsGraduatesTop,
    withGraduates,
} from '@/lib/feedGraduates';
import { defaultFeedLayout, readFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import type { InvitationDocument } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const graduate = (id: string, name: string) => ({ id, name, degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ' });
const maria = graduate('g1', 'Μαρία');
const nikos = graduate('g2', 'Νίκος');

// A graduates section saved before KAN-306, with its own list and a styled name.
const oldSection = {
    ...SAMPLE_SECTIONS.graduates,
    data: { title: 'Οι απόφοιτοί μας', style: 'cap', graduates: [maria, nikos] },
    textStyles: { title: { bold: true }, 'graduates.g1.name': { italic: true } },
} as InvitationSection;

function layoutWith(...extra: InvitationSection[]): InvitationDocument {
    const base = defaultFeedLayout();
    return { ...base, sections: [...base.sections, ...extra] };
}

const find = (document: InvitationDocument, type: InvitationSection['type']) => document.sections.find((section) => section.type === type)!;

describe('moveSectionGraduatesToCover', () => {
    it("moves a graduates section's list and its text styles to the cover", () => {
        const moved = moveSectionGraduatesToCover(layoutWith(oldSection));
        const cover = find(moved, 'feedCover');
        const section = find(moved, 'graduates');
        expect(cover.data).toEqual({ graduates: [maria, nikos] });
        expect(cover.textStyles).toEqual({ 'graduates.g1.name': { italic: true } });
        expect(section.data).toEqual({ title: 'Οι απόφοιτοί μας', style: 'cap' });
        expect(section.textStyles).toEqual({ title: { bold: true } });
    });

    it('leaves the document as it is when the cover already has graduates', () => {
        const base = layoutWith(oldSection);
        const document = {
            ...base,
            sections: base.sections.map((section) =>
                section.type === 'feedCover' ? ({ ...section, data: { graduates: [graduate('g9', 'Ελένη')] } } as InvitationSection) : section,
            ),
        };
        expect(moveSectionGraduatesToCover(document)).toBe(document);
    });

    it('leaves a layout without a graduates section as it is', () => {
        const document = defaultFeedLayout();
        expect(moveSectionGraduatesToCover(document)).toBe(document);
    });

    it('leaves a graduates section without its own list as it is', () => {
        const document = layoutWith(SAMPLE_SECTIONS.graduates as InvitationSection);
        expect(moveSectionGraduatesToCover(document)).toBe(document);
    });

    it('runs when the feed reads a saved layout', () => {
        const dto: FeedLayoutDto = {
            themeSlug: null,
            revision: 1,
            document: layoutWith(oldSection),
            design: null,
            imageUrls: {},
            updatedAt: '2026-11-29T10:00:00Z',
        };
        const { document } = readFeedLayout(dto, null);
        expect(find(document, 'feedCover').data).toEqual({ graduates: [maria, nikos] });
        expect(find(document, 'graduates').data).not.toHaveProperty('graduates');
    });
});

// The cover with this list of graduates.
const coverWith = (graduates: unknown[]) => ({ ...find(defaultFeedLayout(), 'feedCover'), data: { graduates } }) as InvitationSection;

describe('graduateRows', () => {
    it.each([
        [0, []],
        [1, [1]],
        [2, [2]],
        [3, [3]],
        [4, [2, 2]],
        [5, [2, 3]],
        [6, [3, 3]],
        [7, [2, 3, 2]],
        [8, [3, 2, 3]],
        [9, [3, 3, 3]],
        [10, [2, 3, 3, 2]],
    ])('puts %i graduates in rows of %j', (count, rows) => {
        expect(graduateRows(count)).toEqual(rows);
    });
});

describe('graduateInitials', () => {
    it.each([
        ['Μαρία Παπαδοπούλου', 'ΜΠ'],
        ['Νίκος', 'Ν'],
        ['  ', ''],
        ['anna maria smith', 'AS'],
    ])('gives %j the initials %j', (name, initials) => {
        expect(graduateInitials(name)).toBe(initials);
    });
});

describe('coverGraduates', () => {
    const photo = { source: 'media' as const, mediaId: 'm-1' };

    it("gives the cover's graduates with a name or a photo, in order", () => {
        const noName = { ...graduate('g3', '  '), photo };
        const blank = graduate('g4', ' ');
        expect(coverGraduates(coverWith([nikos, blank, noName, maria]))).toEqual([nikos, noName, maria]);
    });

    it('gives none without a cover, a list, or on another section', () => {
        expect(coverGraduates(undefined)).toEqual([]);
        expect(coverGraduates(find(defaultFeedLayout(), 'feedCover'))).toEqual([]);
        expect(coverGraduates(oldSection)).toEqual([]);
    });
});

describe('showsGraduatesTop', () => {
    it('is true only on a Graduation event with at least one graduate', () => {
        expect(showsGraduatesTop('GRADUATION', [maria])).toBe(true);
        expect(showsGraduatesTop('GRADUATION', [])).toBe(false);
        expect(showsGraduatesTop('WEDDING', [maria])).toBe(false);
        expect(showsGraduatesTop(null, [maria])).toBe(false);
        expect(showsGraduatesTop(undefined, [maria])).toBe(false);
    });
});

describe('withGraduates', () => {
    it("puts the cover's graduates on the render context", () => {
        const ctx = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), () => undefined);
        const shown = withGraduates(ctx, coverWith([maria, nikos]));
        expect(shown.graduates).toEqual([maria, nikos]);
        expect(shown.theme).toBe(ctx.theme);
        expect(withGraduates(ctx, undefined).graduates).toEqual([]);
    });
});
