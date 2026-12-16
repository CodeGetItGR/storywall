import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import {
    ADDED_ELEMENT_KINDS,
    addedElementIcon,
    addedElementKinds,
    appendElement,
    linkTextOf,
    NEW_SPACER_HEIGHT,
    newAddedElement,
    removeElement,
    sectionAboveSlot,
    setLinkElement,
    takesAddedElements,
} from '@/lib/invitation/addedElements';
import type { InvitationDocument } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import { MAX_SHORT_TEXT } from '@/lib/invitation/primitives';
import { sampleDraftDocument } from '@/lib/invitation/sampleDraft';
import type { InvitationSection } from '@/lib/invitation/sections';
import { MAX_ELEMENTS } from '@/lib/invitation/textEditing';

const doc = sampleDraftDocument();
const first = doc.sections[0];
const second = doc.sections[1];
const footer = doc.sections.at(-1) as InvitationSection;
const link: InvitationElement = { id: 'l1', kind: 'link', text: 'Hi', url: '' };
const withLink = (document: InvitationDocument, sectionId: string) =>
    produce(document, (draft) => {
        draft.sections.find((section) => section.id === sectionId)?.elements.push(link);
    });

describe('added elements (KAN-336, KAN-337)', () => {
    it('makes a 40px spacer and an empty link, as the old editor did', () => {
        expect(newAddedElement('spacer', 'a')).toEqual({ id: 'a', kind: 'spacer', height: NEW_SPACER_HEIGHT });
        expect(NEW_SPACER_HEIGHT).toBe(40);
        expect(newAddedElement('link', 'b')).toEqual({ id: 'b', kind: 'link', text: '', url: '' });
    });

    it('takes them only in an unlocked Save my date section with room', () => {
        expect(footer.type).toBe('footer');
        expect(takesAddedElements(footer)).toBe(false);
        expect(takesAddedElements(first)).toBe(true);
        expect(takesAddedElements({ ...first, locked: true })).toBe(false);
        expect(
            takesAddedElements({ ...first, elements: Array.from({ length: MAX_ELEMENTS }, (_, i) => ({ id: `s${i}`, kind: 'spacer', height: 8 })) }),
        ).toBe(false);
        for (const block of defaultFeedLayout().sections) expect(takesAddedElements(block)).toBe(false);
    });

    it('finds the section above a "+": none above the first', () => {
        expect(sectionAboveSlot(doc.sections, { id: first.id, place: 'before' })).toBeNull();
        expect(sectionAboveSlot(doc.sections, { id: first.id, place: 'after' })).toBe(first.id);
        expect(sectionAboveSlot(doc.sections, { id: second.id, place: 'before' })).toBe(first.id);
        expect(sectionAboveSlot(doc.sections, { id: 'gone', place: 'after' })).toBeNull();
    });

    it('offers both kinds only where the section above takes them', () => {
        expect(addedElementKinds(doc.sections, first.id)).toEqual(['spacer', 'link']);
        expect(addedElementKinds(doc.sections, footer.id)).toEqual([]);
        expect(addedElementKinds(doc.sections, null)).toEqual([]);
        expect(addedElementKinds(doc.sections, 'gone')).toEqual([]);
    });

    it('appends at the end of the section, never to the footer', () => {
        const next = produce(doc, appendElement(first.id, newAddedElement('spacer', 'sp')));
        expect(next.sections[0].elements.at(-1)).toEqual({ id: 'sp', kind: 'spacer', height: 40 });
        expect(next.sections[0].elements).toHaveLength(first.elements.length + 1);
        expect(produce(doc, appendElement(footer.id, newAddedElement('link', 'l')))).toEqual(doc);
    });

    it('removes an element from an unlocked section only', () => {
        const added = withLink(doc, first.id);
        expect(produce(added, removeElement('l1')).sections[0].elements.some((element) => element.id === 'l1')).toBe(false);
        const locked = produce(added, (draft) => {
            draft.sections[0].locked = true;
        });
        expect(produce(locked, removeElement('l1'))).toEqual(locked);
    });

    it("sets a link's text and address", () => {
        const added = withLink(doc, first.id);
        const next = produce(added, setLinkElement('l1', { text: 'Δείτε', url: 'https://example.com' }));
        expect(next.sections[0].elements.find((element) => element.id === 'l1')).toEqual({ ...link, text: 'Δείτε', url: 'https://example.com' });
    });

    it('keeps a typed button text to one short line', () => {
        expect(linkTextOf('  Δείτε\n  περισσότερα  ')).toBe('Δείτε περισσότερα');
        expect(linkTextOf('x'.repeat(MAX_SHORT_TEXT + 5))).toHaveLength(MAX_SHORT_TEXT);
    });
});

describe('addedElementIcon', () => {
    it('points at an icon beside the section icons for every kind', () => {
        expect(addedElementIcon('spacer')).toBe('/icons/sections/spacer.svg');
        const missing = ADDED_ELEMENT_KINDS.filter((kind) => !existsSync(join(process.cwd(), 'public', addedElementIcon(kind))));
        expect(missing).toEqual([]);
    });
});
