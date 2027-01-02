import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import type { InvitationDocument } from '@/lib/invitation/document';
import {
    addGraduateFact,
    addListItem,
    canAddListItem,
    deleteListItem,
    EDITABLE_LISTS,
    listItems,
    moveListItem,
    removeGraduateFact,
    setGraduateFact,
    updateListItem,
} from '@/lib/invitation/listEdits';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

function documentWith(...sections: InvitationSection[]): InvitationDocument {
    return { ...SAMPLE_DOCUMENT, sections };
}

const run = (document: InvitationDocument, recipe: (draft: InvitationDocument) => void) => produce(document, recipe);
const at = (document: InvitationDocument, index = 0) => document.sections[index];

describe('list edits', () => {
    const faq = SAMPLE_SECTIONS.faq;

    it('adds an empty item at the end, up to the list limit', () => {
        const next = run(documentWith(faq), addListItem(faq.id, 'faq', 'q2'));
        expect(listItems(at(next), 'faq')).toEqual([...faq.data.items, { id: 'q2', question: '', answer: '' }]);

        const full = documentWith({ ...faq, data: { ...faq.data, items: Array.from({ length: 50 }, (_, index) => ({ id: `q${index}`, question: '', answer: '' })) } });
        expect(canAddListItem(at(full), 'faq')).toBe(false);
        expect(run(full, addListItem(faq.id, 'faq', 'extra'))).toBe(full);
    });

    it('changes one field of one item', () => {
        const next = run(documentWith(faq), updateListItem(faq.id, 'faq', 'q1', { answer: 'Όχι.' }));
        expect(listItems(at(next), 'faq')).toEqual([{ id: 'q1', question: 'Υπάρχει πάρκινγκ;', answer: 'Όχι.' }]);
    });

    it('deletes an item and the text styles kept under it', () => {
        const godparents = { ...SAMPLE_SECTIONS.godparents, textStyles: { 'godparents.g1.name': { italic: true }, godparentsTitle: { bold: true } } };
        const next = run(documentWith(godparents), deleteListItem(godparents.id, 'godparents', 'g1'));
        expect(listItems(at(next), 'godparents')?.map((item) => item.id)).toEqual(['g2']);
        expect(at(next).textStyles).toEqual({ godparentsTitle: { bold: true } });
    });

    it('moves an item to where another one is', () => {
        const stays = {
            ...SAMPLE_SECTIONS.accommodation,
            data: {
                ...SAMPLE_SECTIONS.accommodation.data,
                items: ['a', 'b', 'c'].map((id) => ({ ...EDITABLE_LISTS.stays.blank(id), name: id })),
            },
        };
        const next = run(documentWith(stays), moveListItem(stays.id, 'stays', 'a', 'c'));
        expect(listItems(at(next), 'stays')?.map((item) => item.id)).toEqual(['b', 'c', 'a']);

        const document = documentWith(stays);
        expect(run(document, moveListItem(stays.id, 'stays', 'a', 'gone'))).toBe(document);
    });

    it('leaves a section of another type alone', () => {
        const document = documentWith(SAMPLE_SECTIONS.program);
        expect(listItems(at(document), 'faq')).toBeNull();
        expect(run(document, addListItem(SAMPLE_SECTIONS.program.id, 'faq', 'q2'))).toBe(document);
    });

    it('adds to the sponsors list', () => {
        const next = run(documentWith(SAMPLE_SECTIONS.weddingSponsors), addListItem(SAMPLE_SECTIONS.weddingSponsors.id, 'sponsors', 'k2'));
        expect(listItems(at(next), 'sponsors')).toEqual([{ id: 'k1', name: 'Κώστας' }, { id: 'k2', name: '' }]);
    });
});

// KAN-306: the graduates list lives on the feed's cover block, which starts without one.
describe("the cover's graduates", () => {
    const cover = SAMPLE_SECTIONS.feedCover;
    const bare = { ...cover, data: {} } as InvitationSection;
    const graduate = { id: 'g1', name: 'Μαρία', degree: '', university: '' };
    const withGraduate = (facts?: string[]) =>
        documentWith({ ...cover, data: { graduates: [facts ? { ...graduate, facts } : graduate] } } as InvitationSection);
    const facts = (document: InvitationDocument) => (listItems(at(document), 'coverGraduates') ?? [])[0]?.facts;

    it('is an editable list of at most ten on the cover', () => {
        expect(EDITABLE_LISTS.coverGraduates).toMatchObject({ type: 'feedCover', key: 'graduates', max: 10 });
        expect(listItems(bare, 'coverGraduates')).toEqual([]);
        expect(canAddListItem(bare, 'coverGraduates')).toBe(true);
    });

    it('starts the list with the first graduate added', () => {
        const next = run(documentWith(bare), addListItem(cover.id, 'coverGraduates', 'g1'));
        expect(at(next).data).toEqual({ graduates: [{ id: 'g1', name: '', degree: '', university: '' }] });
    });

    it('moves nothing on a cover without a list', () => {
        const next = run(documentWith(bare), moveListItem(cover.id, 'coverGraduates', 'a', 'b'));
        expect(listItems(at(next), 'coverGraduates')).toEqual([]);
    });

    it('adds fun facts up to three', () => {
        let document = withGraduate();
        for (let i = 0; i < 4; i++) document = run(document, addGraduateFact(cover.id, 'g1'));
        expect(facts(document)).toEqual(['', '', '']);
    });

    it('sets a fun fact by its place', () => {
        const next = run(withGraduate(['a', 'b']), setGraduateFact(cover.id, 'g1', 1, 'Παίζει κιθάρα'));
        expect(facts(next)).toEqual(['a', 'Παίζει κιθάρα']);
        const document = withGraduate(['a']);
        expect(run(document, setGraduateFact(cover.id, 'g1', 3, 'x'))).toBe(document);
    });

    it('removes a fun fact by its place, and the list with the last one', () => {
        const next = run(withGraduate(['a', 'b']), removeGraduateFact(cover.id, 'g1', 0));
        expect(facts(next)).toEqual(['b']);
        const emptied = run(next, removeGraduateFact(cover.id, 'g1', 0));
        expect(listItems(at(emptied), 'coverGraduates')?.[0]).toEqual(graduate);
        expect('facts' in (listItems(at(emptied), 'coverGraduates')?.[0] ?? {})).toBe(false);
    });

    it('leaves a graduate it cannot find alone', () => {
        const document = withGraduate(['a']);
        expect(run(document, addGraduateFact(cover.id, 'gone'))).toBe(document);
        expect(run(document, removeGraduateFact(cover.id, 'gone', 0))).toBe(document);
    });
});
