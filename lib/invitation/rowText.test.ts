import { describe, expect, it, vi } from 'vitest';

import { storyDocument, storySection } from '@/.storybook/invitation';
import { isRowText, isRowTextPath } from '@/lib/invitation/rowText';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

describe('isRowTextPath', () => {
    it('is a row of an FAQ or a schedule', () => {
        expect(isRowTextPath('faq', 'items.q1.question')).toBe(true);
        expect(isRowTextPath('faq', 'items.q1.answer')).toBe(true);
        expect(isRowTextPath('program', 'items.p1.time')).toBe(true);
        expect(isRowTextPath('programIcons', 'items.p1.description')).toBe(true);
    });

    it('is not a heading or another section', () => {
        expect(isRowTextPath('faq', 'title')).toBe(false);
        expect(isRowTextPath('programIcons', 'subtitle')).toBe(false);
        expect(isRowTextPath('accommodation', 'items.s1.name')).toBe(false);
        expect(isRowTextPath('faq', 'items.q1')).toBe(false);
    });
});

describe('isRowText', () => {
    const faq = storySection('faq', { items: [{ id: 'q1', question: 'Q', answer: 'A' }] });
    const document = storyDocument([faq]);

    it('reads the open text against its section', () => {
        expect(isRowText(document, { kind: 'field', sectionId: faq.id, path: 'items.q1.answer' })).toBe(true);
        expect(isRowText(document, { kind: 'field', sectionId: faq.id, path: 'title' })).toBe(false);
    });

    it('is false with no text open, for an added text, and for a missing section', () => {
        expect(isRowText(document, null)).toBe(false);
        expect(isRowText(document, { kind: 'element', elementId: 'text-1' })).toBe(false);
        expect(isRowText(document, { kind: 'field', sectionId: 'gone', path: 'items.q1.answer' })).toBe(false);
    });
});
