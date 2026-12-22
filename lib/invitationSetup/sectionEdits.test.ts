import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createSection } from '@/lib/invitation/newSection';
import {
    dropEmptyItems,
    instagramLink,
    joinSponsors,
    openNewItem,
    removeItem,
    setItemField,
    setSetupText,
    shownInstagram,
    splitSponsors,
    toggleColor,
} from '@/lib/invitationSetup/sectionEdits';

const copy = sectionCopy('el');
const withSection = (type: 'faq' | 'accommodation' | 'invitation', visible = true): InvitationDocument => {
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

describe('sponsors in one field', () => {
    const photo = { source: 'media', mediaId: 'm-1' } as const;
    const before = [{ id: 'a', name: 'Anna' }, { id: 'b', name: 'Bill', photo }, { id: 'c', name: 'Chris' }];

    it('reads as names with commas between them', () => {
        expect(joinSponsors([...before, { name: ' ' }])).toBe('Anna, Bill, Chris');
    });

    it('keeps the photo of a name that stays, when another goes', () => {
        expect(splitSponsors('Bill, Chris', before)).toEqual([before[1], before[2]]);
    });

    it('keeps the photo while a name is being changed', () => {
        expect(splitSponsors('Anna, Billy, Chris', before)[1]).toEqual({ id: 'b', name: 'Billy', photo });
    });

    it('gives a new name its own row and drops empty ones', () => {
        const next = splitSponsors('Anna, Bill, Chris, Dora, ', before);
        expect(next.map((sponsor) => sponsor.name)).toEqual(['Anna', 'Bill', 'Chris', 'Dora']);
        expect(new Set(next.map((sponsor) => sponsor.id)).size).toBe(4);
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
