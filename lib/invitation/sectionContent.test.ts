import { describe, expect, it } from 'vitest';

import { sectionCopy, sectionHinter } from '@/lib/invitation/__fixtures__/sectionStart';
import { isEmptyForGuests } from '@/lib/invitation/gallery';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import type { RenderContext } from '@/lib/invitation/render';
import { DRESS_CODE_START_NOTES, holdsOnlyHeadings } from '@/lib/invitation/sectionContent';
import type { InvitationSection } from '@/lib/invitation/sections';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

// The sections whose content is something to fill in: a new one shows guests only headings, so it is hidden.
const FILLED_IN: NewSectionType[] = [
    'invitation',
    'contact',
    'coupleContact',
    'gift',
    'baby',
    'parentsPhoto',
    'godparents',
    'weddingSponsors',
    'parentsSimple',
    'parents',
    'locations',
    'accommodation',
    'program',
    'programIcons',
    'faq',
    'coupleNames',
    'coupleProfiles',
    'coupleProfilesSimple',
    'weddingSponsorsSimple',
    'ourStoryProposal',
];
// These always show guests something of their own (owner, 2026-11-30).
const ALWAYS_SHOWN: NewSectionType[] = ['rsvp', 'dressCode', 'date', 'countdown'];

const guest = {} as RenderContext;
const editor = { renderText: () => null } as unknown as RenderContext;
const hostPreview = { hint: sectionHinter('el', 'WEDDING') } as unknown as RenderContext;
const make = (type: NewSectionType, eventType = 'WEDDING') => createSection(type, eventType, undefined, sectionCopy('el'));

function withData(section: InvitationSection, data: Record<string, unknown>): InvitationSection {
    return { ...section, data: { ...section.data, ...data } } as InvitationSection;
}

describe('a section with only its headings (KAN-294)', () => {
    describe.each(['WEDDING', 'BAPTISM', 'BIRTHDAY'])('for %s', (eventType) => {
        it.each(FILLED_IN)('hides a new %s from guests, and shows it to the host', (type) => {
            const section = make(type, eventType);
            expect(holdsOnlyHeadings(section)).toBe(true);
            expect(isEmptyForGuests(section, guest)).toBe(true);
            expect(isEmptyForGuests(section, editor)).toBe(false);
            expect(isEmptyForGuests(section, hostPreview)).toBe(false);
        });
    });

    it.each(ALWAYS_SHOWN)('keeps a new %s for guests', (type) => {
        expect(isEmptyForGuests(make(type), guest)).toBe(false);
    });

    it('shows guests the section once one field is filled in', () => {
        expect(isEmptyForGuests(withData(make('contact'), { phone: '6912345678' }), guest)).toBe(false);
        expect(isEmptyForGuests(withData(make('gift'), { iban: 'GR16 0110 1250 0000 0001 2300 695' }), guest)).toBe(false);
        expect(isEmptyForGuests(withData(make('gift'), { accountHolder: 'Μαρία Παπαδοπούλου' }), guest)).toBe(false);
        expect(isEmptyForGuests(withData(make('locations'), { receptionMap: 'https://maps.example/villa' }), guest)).toBe(false);
        expect(isEmptyForGuests(withData(make('invitation'), { text: '  ' }), guest)).toBe(true);
    });

    it('shows guests a row the host filled in, among empty ones', () => {
        const program = make('program');
        if (program.type !== 'program') throw new Error('expected a program');
        const [first, ...rest] = program.data.items;
        const filled = withData(program, { items: [{ ...first, label: 'Τελετή' }, ...rest] });
        expect(isEmptyForGuests(filled, guest)).toBe(false);
    });

    it('shows guests a text the host added to the section', () => {
        const section = make('faq');
        const text = { id: 't1', kind: 'text', text: 'Καλώς ήρθατε' } as unknown as InvitationSection['elements'][number];
        expect(isEmptyForGuests({ ...section, elements: [text] } as InvitationSection, guest)).toBe(false);
    });

    describe('with pictures', () => {
        const picture = (image: { source: 'theme'; assetId: string } | { source: 'media'; mediaId: string }) => ({ id: 'p1', kind: 'image' as const, image, width: 220 });
        const drawing = picture({ source: 'theme', assetId: 'el-olive' });
        const photo = picture({ source: 'media', mediaId: 'm-1' });
        const withElements = (section: InvitationSection, elements: InvitationSection['elements']) => ({ ...section, elements }) as InvitationSection;

        it.each(FILLED_IN)("still hides a new %s that has only the theme's own drawing", (type) => {
            const section = withElements(make(type), [drawing]);
            expect(isEmptyForGuests(section, guest)).toBe(true);
            expect(isEmptyForGuests(section, editor)).toBe(false);
            expect(isEmptyForGuests(section, hostPreview)).toBe(false);
        });

        it("still hides a new event's dress code without colours that has only the theme's own drawing", () => {
            const dressCode = withData(make('dressCode'), { colors: [] });
            const ready = { readyText: 'x' } as RenderContext;
            expect(isEmptyForGuests(withElements(dressCode, [drawing]), ready)).toBe(true);
            expect(isEmptyForGuests(withElements(dressCode, [photo]), ready)).toBe(false);
        });

        it('shows guests a picture the host added, next to the drawing too', () => {
            expect(isEmptyForGuests(withElements(make('coupleContact'), [photo]), guest)).toBe(false);
            expect(isEmptyForGuests(withElements(make('coupleContact'), [drawing, photo]), guest)).toBe(false);
        });

        it('shows guests the drawing with the section once a field is filled in', () => {
            expect(isEmptyForGuests(withElements(withData(make('contact'), { phone: '6912345678' }), [drawing]), guest)).toBe(false);
        });
    });
});

it("knows the dress code's starting note in every language", () => {
    expect(DRESS_CODE_START_NOTES).toEqual([el, en].map((messages) => messages.SectionStart.text.dressCodeNote));
});
