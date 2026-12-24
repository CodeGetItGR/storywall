import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createSection } from '@/lib/invitation/newSection';
import {
    addSponsor,
    dropEmptyItems,
    dropEmptySponsors,
    instagramLink,
    nameSponsor,
    openNewItem,
    removeItem,
    type SectionOf,
    setItemField,
    setSetupText,
    shownInstagram,
    toggleColor,
} from '@/lib/invitationSetup/sectionEdits';

const copy = sectionCopy('el');
const withSection = (type: 'faq' | 'accommodation' | 'invitation' | 'weddingSponsors', visible = true): InvitationDocument => {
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
        expect(people(produce(withSponsors([anna, bill]), nameSponsor('sec', 'b', 'Bill, MD')))).toEqual([anna, { id: 'b', name: 'Bill, MD', photo }]);
        expect(people(produce(withSponsors([anna, bill]), nameSponsor('sec', 'b', '')))).toEqual([anna, { id: 'b', name: '', photo }]);
    });

    it('adds the first person as their name is typed', () => {
        expect(people(produce(withSponsors([]), nameSponsor('sec', 'new', 'A')))).toEqual([{ id: 'new', name: 'A' }]);
    });

    it('adds up to the most a section holds', () => {
        const full = Array.from({ length: 20 }, (_, index) => ({ id: `p${index}`, name: 'A' }));
        expect(people(produce(withSponsors(full.slice(1)), addSponsor('sec', 'new')))).toHaveLength(20);
        expect(people(produce(withSponsors(full), addSponsor('sec', 'new')))).toEqual(full);
    });

    it('drops people without a name or a photo, but not the only one', () => {
        const unnamed = { id: 'c', name: ' ', photo };
        expect(people(produce(withSponsors([anna, { id: 'x', name: ' ' }, unnamed]), dropEmptySponsors('sec')))).toEqual([anna, unnamed]);
        expect(people(produce(withSponsors([{ id: 'x', name: '' }, { id: 'y', name: '' }]), dropEmptySponsors('sec')))).toEqual([{ id: 'x', name: '' }]);
        const untouched = withSponsors([{ id: 'x', name: '' }]);
        expect(produce(untouched, dropEmptySponsors('sec'))).toBe(untouched);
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
