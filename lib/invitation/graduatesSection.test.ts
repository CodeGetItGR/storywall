import { describe, expect, it } from 'vitest';

import { FEED_ADD_TYPES, feedAddList } from '@/lib/feedAddList';
import { defaultFeedLayout, PAID_FEED_SECTION_TYPES } from '@/lib/feedLayout';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { graduateHasContent } from '@/lib/invitation/listContent';
import { EDITABLE_LISTS } from '@/lib/invitation/listEdits';
import { uniqueListItemIds } from '@/lib/invitation/listIds';
import { createSection } from '@/lib/invitation/newSection';
import { isPhotoField } from '@/lib/invitation/photoSlots';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { addableSectionTypes } from '@/lib/invitation/sectionRules';
import { GRADUATE_MAX_FACTS, MULTI_INSTANCE_SECTION_TYPES, SECTION_DATA_SCHEMAS, sectionSchema } from '@/lib/invitation/sections';

const graduate = (id: string) => ({ id, name: 'Μαρία', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ' });

// Spec 2026-11-26-graduation-event-type-design.md §5.
describe('the graduates section', () => {
    const schema = SECTION_DATA_SCHEMAS.graduates;

    it('holds a title and up to ten graduates with a name, degree, university and optional photo', () => {
        expect(schema.safeParse({ title: 'Οι απόφοιτοί μας', graduates: [] }).success).toBe(true);
        expect(schema.safeParse({ title: 't', graduates: Array.from({ length: 10 }, (_, i) => graduate(`g${i}`)) }).success).toBe(true);
        expect(schema.safeParse({ title: 't', graduates: Array.from({ length: 11 }, (_, i) => graduate(`g${i}`)) }).success).toBe(false);
        expect(schema.safeParse({ title: 't', graduates: [{ id: 'g1', name: 'Μαρία', degree: 'Νομική' }] }).success).toBe(false);
        expect(schema.safeParse({ title: 't', graduates: [], desktopColumns: 2 }).success).toBe(false);
        expect(schema.safeParse(SAMPLE_SECTIONS.graduates.data).success).toBe(true);
    });

    it('is one block per event', () => {
        expect(MULTI_INSTANCE_SECTION_TYPES.has('graduates')).toBe(false);
    });

    // The graduates are the cover's (KAN-306): a new block has only its title and style.
    it("starts titled in the host's language, with no list of its own", () => {
        const ids = ['s1'];
        const section = createSection('graduates', 'GRADUATION', () => ids.shift()!, sectionCopy('el'));
        expect(section).toMatchObject({ id: 's1', type: 'graduates', name: 'Απόφοιτοι' });
        expect(section.data).toEqual({ title: 'Οι απόφοιτοί μας', style: 'cap' });
        expect(createSection('graduates', 'GRADUATION', undefined, sectionCopy('en')).data).toEqual({ title: 'Our graduates', style: 'cap' });
    });

    it("keeps each graduate's photo in its own slot", () => {
        expect(isPhotoField('graduates', 'graduates.g1.photo')).toBe(true);
        expect(isPhotoField('graduates', 'graduates.g1.name')).toBe(false);
    });

    it("has no list to edit (the cover's is the one), and an old list's repeated ids are made unique", () => {
        expect(EDITABLE_LISTS).not.toHaveProperty('graduates');
        expect(EDITABLE_LISTS.coverGraduates).toMatchObject({ type: 'feedCover', key: 'graduates', max: 10 });
        const twice = { ...SAMPLE_SECTIONS.graduates, data: { title: 't', graduates: [graduate('g1'), graduate('g1')] } };
        expect(uniqueListItemIds(twice).data).toMatchObject({ graduates: [{ id: 'g1' }, { id: 'g1-2' }] });
    });

    it('shows guests a graduate with any of its fields or a photo', () => {
        expect(graduateHasContent({ id: 'g', name: '', degree: '', university: '' })).toBe(false);
        expect(graduateHasContent({ id: 'g', name: '', degree: 'Νομική', university: '' })).toBe(true);
        expect(graduateHasContent({ id: 'g', name: '', degree: '', university: '', photo: { source: 'media', mediaId: 'm' } })).toBe(true);
    });
});

describe('the Graduates block on the feed', () => {
    it("is in a graduation's Add section list, in the owner's order, and nobody else's", () => {
        expect(feedAddList(defaultFeedLayout(), 'GRADUATION', [])).toEqual([
            'invitation',
            'graduates',
            'date',
            'countdown',
            'locations',
            'gallery',
            'faq',
            'accommodation',
            'contact',
            'photo',
            'blank',
        ]);
        expect(feedAddList(defaultFeedLayout(), 'BIRTHDAY', [])).not.toContain('graduates');
        expect(FEED_ADD_TYPES).toContain('graduates');
    });

    it('is offered once', () => {
        const layout = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, SAMPLE_SECTIONS.graduates] };
        expect(feedAddList(layout, 'GRADUATION', [])).not.toContain('graduates');
    });

    it('needs Save my date', () => {
        expect(PAID_FEED_SECTION_TYPES).toContain('graduates');
    });

    // The block is the feed's only: the standalone Save my date editor never offers it.
    it('stays out of the standalone editor', () => {
        const document = { ...defaultFeedLayout(), sections: [] };
        expect(addableSectionTypes(document, 'GRADUATION', 'host')).not.toContain('graduates');
        expect(addableSectionTypes(document, 'GRADUATION', 'admin')).not.toContain('graduates');
    });
});

describe('graduates style', () => {
    const base = SAMPLE_SECTIONS.graduates;

    it('keeps one of the five styles and refuses others', () => {
        for (const style of ['plain', 'cap', 'stickers', 'polaroids', 'cover']) {
            expect(sectionSchema.safeParse({ ...base, data: { ...base.data, style } }).success).toBe(true);
        }
        expect(sectionSchema.safeParse({ ...base, data: { ...base.data, style: 'gold' } }).success).toBe(false);
    });

    it('reads a block saved before styles existed', () => {
        const data = { title: base.data.title, graduates: base.data.graduates };
        expect(sectionSchema.safeParse({ ...base, data }).success).toBe(true);
    });

    it('starts a new block with the cap', () => {
        let n = 0;
        const made = createSection('graduates', 'GRADUATION', () => `id-${++n}`);
        expect(made.type === 'graduates' && made.data.style).toBe('cap');
    });
});

// Spec 2026-11-29-graduates-top-design.md: the list lives on the feed's cover block (KAN-306).
describe("the cover's graduates", () => {
    const cover = SECTION_DATA_SCHEMAS.feedCover;
    const graduatesData = SECTION_DATA_SCHEMAS.graduates;

    it('gives each graduate up to three one-line fun facts', () => {
        const withFacts = (facts: string[]) => ({ graduates: [{ ...graduate('g1'), facts }] });
        expect(GRADUATE_MAX_FACTS).toBe(3);
        expect(cover.safeParse(withFacts(['a', 'b', 'c'])).success).toBe(true);
        expect(cover.safeParse(withFacts(['a', 'b', 'c', 'd'])).success).toBe(false);
        expect(cover.safeParse(withFacts(['x'.repeat(301)])).success).toBe(false);
    });

    it('holds up to ten graduates, or none at all', () => {
        expect(cover.safeParse({ graduates: Array.from({ length: 10 }, (_, i) => graduate(`g${i}`)) }).success).toBe(true);
        expect(cover.safeParse({ graduates: Array.from({ length: 11 }, (_, i) => graduate(`g${i}`)) }).success).toBe(false);
        expect(cover.safeParse({}).success).toBe(true);
        expect(cover.safeParse(SAMPLE_SECTIONS.feedCover.data).success).toBe(true);
    });

    it('leaves the Graduates section with only its title and style', () => {
        expect(graduatesData.safeParse({ title: 'Οι απόφοιτοί μας', style: 'cap' }).success).toBe(true);
        expect(SAMPLE_SECTIONS.graduates.data).toEqual({ title: 'Οι απόφοιτοί μας', style: 'cap' });
    });

    it("keeps each graduate's photo in its own slot on the cover", () => {
        expect(isPhotoField('feedCover', 'graduates.g1.photo')).toBe(true);
        expect(isPhotoField('feedCover', 'graduates.g1.name')).toBe(false);
    });
});
