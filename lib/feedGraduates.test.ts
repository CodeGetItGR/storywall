import { describe, expect, it } from 'vitest';

import type { FeedLayoutDto } from '@/lib/api/types';
import {
    coverGraduates,
    coverTakesEditTaps,
    coverTopKind,
    graduateInitials,
    graduateNameSize,
    graduatePhotoSlot,
    graduateRowLook,
    graduateRows,
    graduatesInRows,
    graduatesRowButtons,
    graduateTilePhoto,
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

    it('keeps the blank ones too in edit mode, where a graduate just added waits for its name and photo', () => {
        const blank = graduate('g4', ' ');
        expect(coverGraduates(coverWith([nikos, blank, maria]), { withBlanks: true })).toEqual([nikos, blank, maria]);
        expect(coverGraduates(undefined, { withBlanks: true })).toEqual([]);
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

describe('graduatesInRows', () => {
    it('splits the graduates into the rows graduateRows gives, in order', () => {
        const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
        expect(graduatesInRows(names)).toEqual([
            ['a', 'b'],
            ['c', 'd', 'e'],
            ['f', 'g'],
        ]);
        expect(graduatesInRows(['a'])).toEqual([['a']]);
        expect(graduatesInRows([])).toEqual([]);
    });
});

describe('graduateRowLook', () => {
    it('gives one graduate the banner shape, at least 300px tall', () => {
        expect(graduateRowLook(1, 1).height).toBe('aspect-16/11 min-h-[300px] sm:min-h-[375px]');
    });

    it('gives a lone row of two or three 300px', () => {
        expect(graduateRowLook(2, 1).height).toBe('h-[300px] sm:h-[375px]');
        expect(graduateRowLook(3, 1).height).toBe('h-[300px] sm:h-[375px]');
    });

    it('gives rows of two 200px and rows of three 175px when there are several', () => {
        expect(graduateRowLook(2, 3).height).toBe('h-[200px] sm:h-[250px]');
        expect(graduateRowLook(3, 2).height).toBe('h-[175px] sm:h-[219px]');
    });

    it('writes names smaller in rows of three', () => {
        expect(graduateRowLook(1, 1).nameSize).toBe(18);
        expect(graduateRowLook(2, 2).nameSize).toBe(18);
        expect(graduateRowLook(3, 2).nameSize).toBe(15);
    });
});

describe('graduateNameSize', () => {
    it('keeps a name whose words fit at full size', () => {
        expect(graduateNameSize('Μαρία Παπαδοπούλου', 2)).toBe(18);
        expect(graduateNameSize('Νίκος', 3)).toBe(15);
    });

    it('shrinks a name whose longest word would not fit the tile, never below 11px', () => {
        expect(graduateNameSize('Παπαδημητροπούλου', 3)).toBeLessThan(15);
        expect(graduateNameSize('Παπαδημητροπούλου', 3)).toBeGreaterThanOrEqual(11);
        expect(graduateNameSize('Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου', 2)).toBeLessThan(18);
        expect(graduateNameSize('Α'.repeat(60), 3)).toBe(11);
    });

    it('breaks words at hyphens too', () => {
        expect(graduateNameSize('Άννα-Μαρία', 3)).toBe(15);
    });
});

describe('graduateTilePhoto', () => {
    const ctx = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), (mediaId) => `https://media.example/${mediaId}`);

    it("gives the photo's URL and the graduate's name as alt", () => {
        expect(graduateTilePhoto({ ...maria, photo: { source: 'media', mediaId: 'm-1' } }, ctx)).toEqual({
            src: 'https://media.example/m-1',
            alt: 'Μαρία',
        });
    });

    it('gives no URL without a photo, and the fixed photo label for a graduate with no name', () => {
        expect(graduateTilePhoto(maria, ctx).src).toBeUndefined();
        expect(graduateTilePhoto({ ...maria, name: ' ' }, ctx).alt).toBe(ctx.labels.photoAlt);
    });
});

describe('coverTopKind', () => {
    it('draws the graduates on a Graduation event with at least one', () => {
        expect(coverTopKind('GRADUATION', [maria], true)).toBe('graduates');
        expect(coverTopKind('GRADUATION', [maria], false)).toBe('graduates');
    });

    it("offers the host the first graduate's add, and shows guests the banner", () => {
        expect(coverTopKind('GRADUATION', [], true)).toBe('addGraduate');
        expect(coverTopKind('GRADUATION', [], false)).toBe('banner');
    });

    it('keeps the banner on every other event type', () => {
        expect(coverTopKind('WEDDING', [maria], true)).toBe('banner');
        expect(coverTopKind('WEDDING', [], true)).toBe('banner');
        expect(coverTopKind(null, [], true)).toBe('banner');
    });
});

describe('coverTakesEditTaps', () => {
    const cover = { ...SAMPLE_SECTIONS.feedCover, id: 'cover' } as InvitationSection;
    const prompt = { ...SAMPLE_SECTIONS.feedPrompt, id: 'p' } as InvitationSection;

    it("lets the host reach the graduates' tools on a Graduation event's cover", () => {
        expect(coverTakesEditTaps(cover, 'GRADUATION')).toBe(true);
        expect(coverTakesEditTaps(cover, 'WEDDING')).toBe(false);
        expect(coverTakesEditTaps(prompt, 'GRADUATION')).toBe(false);
    });
});

describe('graduatePhotoSlot', () => {
    it("is the graduate's photo field on the cover", () => {
        expect(graduatePhotoSlot('cover', 'g1')).toEqual({ kind: 'field', sectionId: 'cover', path: 'graduates.g1.photo' });
    });
});

describe('graduatesRowButtons', () => {
    it('puts a lone button in the middle of the date and place row', () => {
        expect(graduatesRowButtons(3, false)).toEqual({ middle: ['graduates'], below: [] });
        expect(graduatesRowButtons(1, true)).toEqual({ middle: ['gift'], below: [] });
    });

    it('puts two buttons on a line under the row', () => {
        expect(graduatesRowButtons(2, true)).toEqual({ middle: [], below: ['graduates', 'gift'] });
    });

    it('has no Graduates button for a lone graduate, whose details are under the photo', () => {
        expect(graduatesRowButtons(1, false)).toEqual({ middle: [], below: [] });
    });
});
