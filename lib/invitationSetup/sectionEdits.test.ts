import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createSection } from '@/lib/invitation/newSection';
import {
    addPerson,
    dropEmptyItems,
    dropEmptyPeople,
    instagramLink,
    listItemFilled,
    listMax,
    namePerson,
    openNewItem,
    removeItem,
    type SectionOf,
    setItemField,
    setSetupText,
    setupItems,
    shownInstagram,
    toggleColor,
} from '@/lib/invitationSetup/sectionEdits';

const copy = sectionCopy('el');
const withSection = (type: 'faq' | 'accommodation' | 'invitation' | 'weddingSponsors' | 'godparents', visible = true): InvitationDocument => {
    const section = { ...createSection(type, 'WEDDING', undefined, copy), id: 'sec', visible };
    const base = defaultFeedLayout();
    return { ...base, sections: [...base.sections, section] } as InvitationDocument;
};
const section = (document: InvitationDocument, type: string) => document.sections.find((item) => item.type === type) as never as { data: Record<string, never>; visible: boolean };

describe('invitation text', () => {
    it('fills in the section, and shows it when it was hidden', () => {
        const next = produce(withSection('invitation', false), setSetupText('Come along', { eventType: 'WEDDING', copy }));
        expect(section(next, 'invitation')).toMatchObject({ visible: true, data: { text: 'Come along' } });
    });

    it('adds the section when the invitation has none', () => {
        const next = produce(defaultFeedLayout(), setSetupText('Come along', { eventType: 'WEDDING', copy }));
        expect(section(next, 'invitation').data).toEqual({ text: 'Come along' });
    });
});

describe('sponsors', () => {
    const photo = { source: 'media', mediaId: 'm-1' } as const;
    const withSponsors = (sponsors: SectionOf<'weddingSponsors'>['data']['sponsors']) => {
        const document = withSection('weddingSponsors');
        return produce(document, (draft) => {
            (section(draft as InvitationDocument, 'weddingSponsors').data as unknown as { sponsors: unknown }).sponsors = sponsors;
        });
    };
    const people = (document: InvitationDocument) => section(document, 'weddingSponsors').data.sponsors;
    const [anna, bill] = [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Bill', photo }];

    it('keeps the id and photo of someone being renamed, and a comma in the name', () => {
        expect(people(produce(withSponsors([anna, bill]), namePerson('sec', 'sponsors', 'b', 'Bill, MD')))).toEqual([anna, { id: 'b', name: 'Bill, MD', photo }]);
        expect(people(produce(withSponsors([anna, bill]), namePerson('sec', 'sponsors', 'b', '')))).toEqual([anna, { id: 'b', name: '', photo }]);
    });

    it('adds the first person as their name is typed', () => {
        expect(people(produce(withSponsors([]), namePerson('sec', 'sponsors', 'new', 'A')))).toEqual([{ id: 'new', name: 'A' }]);
    });

    it('adds up to the most a section holds', () => {
        const full = Array.from({ length: 20 }, (_, index) => ({ id: `p${index}`, name: 'A' }));
        expect(people(produce(withSponsors(full.slice(1)), addPerson('sec', 'sponsors', 'new')))).toHaveLength(20);
        expect(people(produce(withSponsors(full), addPerson('sec', 'sponsors', 'new')))).toEqual(full);
    });

    it('drops people without a name or a photo, but not the only one', () => {
        const unnamed = { id: 'c', name: ' ', photo };
        expect(people(produce(withSponsors([anna, { id: 'x', name: ' ' }, unnamed]), dropEmptyPeople('sec', 'sponsors')))).toEqual([anna, unnamed]);
        expect(people(produce(withSponsors([{ id: 'x', name: '' }, { id: 'y', name: '' }]), dropEmptyPeople('sec', 'sponsors')))).toEqual([{ id: 'x', name: '' }]);
        const untouched = withSponsors([{ id: 'x', name: '' }]);
        expect(produce(untouched, dropEmptyPeople('sec', 'sponsors'))).toBe(untouched);
    });

    it('does the same for the godparents', () => {
        const document = withSection('godparents');
        const typed = produce(document, (draft) => {
            namePerson('sec', 'godparents', 'new', 'Eleni')(draft);
            dropEmptyPeople('sec', 'godparents')(draft);
        });
        expect(section(typed, 'godparents').data.godparents).toEqual([{ id: 'new', name: 'Eleni' }]);
    });
});

describe('lists', () => {
    it('opens one empty row in place of the starting ones, and fills it in', () => {
        let next = produce(withSection('faq'), openNewItem('sec', 'faq', 'new'));
        next = produce(next, setItemField('sec', 'faq', 'new', 'question', 'Parking?'));
        expect(section(next, 'faq').data.items).toEqual([{ id: 'new', question: 'Parking?', answer: '' }]);
        expect(section(produce(next, removeItem('sec', 'faq', 'new')), 'faq').data.items).toEqual([]);
    });

    it('drops empty rows but the one being filled in, and keeps what the wizard does not show', () => {
        const stay = { id: 'h', name: '', address: '', phone: '210', email: '', website: '', mapUrl: '' };
        let next = produce(withSection('accommodation'), openNewItem('sec', 'accommodation', 'new'));
        next = produce(next, (draft) => {
            (section(draft as InvitationDocument, 'accommodation').data.items as unknown[]).push(stay);
        });
        expect(section(produce(next, dropEmptyItems('sec', 'accommodation', 'new')), 'accommodation').data.items).toHaveLength(2);
        expect(section(produce(next, dropEmptyItems('sec', 'accommodation')), 'accommodation').data.items).toEqual([stay]);
    });
});

describe('graduates', () => {
    const start = defaultFeedLayout();
    const cover = start.sections.find((item) => item.type === 'feedCover')!.id;
    const graduates = (document: InvitationDocument) => setupItems(document.sections.find((item) => item.id === cover));
    const maria = { id: 'm', name: 'Maria', degree: 'Law', university: 'AUTH', facts: ['Fast reader'] };
    const withMaria = produce(start, (draft) => {
        const section = draft.sections.find((item) => item.id === cover);
        if (section?.type === 'feedCover') section.data.graduates = [maria];
    });

    it('starts the list with the first one, and takes it away with the last', () => {
        const first = produce(produce(start, openNewItem(cover, 'feedCover', 'g')), setItemField(cover, 'feedCover', 'g', 'name', 'Anna'));
        expect(graduates(first)).toEqual([{ id: 'g', name: 'Anna', degree: '', university: '' }]);
        const none = produce(first, removeItem(cover, 'feedCover', 'g'));
        expect(none.sections.find((item) => item.id === cover)?.data).not.toHaveProperty('graduates');
        expect(produce(start, dropEmptyItems(cover, 'feedCover'))).toBe(start);
    });

    it('keeps what the wizard does not show, and drops the empty ones', () => {
        const next = produce(produce(withMaria, openNewItem(cover, 'feedCover', 'g')), setItemField(cover, 'feedCover', 'm', 'degree', 'Physics'));
        expect(graduates(next)).toHaveLength(2);
        expect(graduates(produce(next, dropEmptyItems(cover, 'feedCover')))).toEqual([{ ...maria, degree: 'Physics' }]);
        expect(listItemFilled('feedCover', { ...maria, name: '', degree: '', university: '' })).toBe(true);
        expect(listMax('feedCover')).toBe(10);
    });
});

describe('Instagram', () => {
    it.each(['maria', '@maria', 'https://instagram.com/maria/'])('saves %s as a link', (typed) => {
        expect(instagramLink(typed)).toBe('https://instagram.com/maria');
    });

    it('clears, refuses what is no account, and shows the account name', () => {
        expect(instagramLink(' ')).toBe('');
        expect(instagramLink('maria and john')).toBeNull();
        expect(shownInstagram('https://www.instagram.com/maria')).toBe('@maria');
        expect(shownInstagram('')).toBe('');
    });
});

it('taps a colour on and off, up to the most a section holds', () => {
    expect(toggleColor(['#FFFFFF'], '#ffffff')).toEqual([]);
    expect(toggleColor([], '#ffffff')).toEqual(['#ffffff']);
    const full = Array.from({ length: 12 }, (_, index) => `#0000${10 + index}`);
    expect(toggleColor(full, '#ffffff')).toEqual(full);
});
