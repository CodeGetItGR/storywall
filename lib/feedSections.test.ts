import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout, PLAIN_FEED_STYLE } from '@/lib/feedLayout';
import {
    createFeedModeSection,
    feedPreviewSection,
    hasFeedSection,
    oneLinePrompt,
    savedFeedPromptText,
    setFeedPromptText,
    withFeedPromptText,
} from '@/lib/feedSections';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import { FEED_MODE_SECTION_TYPES } from '@/lib/invitation/sections';

describe('feed sections', () => {
    it('starts each one plain and empty', () => {
        expect(createFeedModeSection('feedPrompt', () => 'id-1')).toMatchObject({
            id: 'id-1',
            type: 'feedPrompt',
            visible: true,
            locked: false,
            data: { text: '' },
            style: PLAIN_FEED_STYLE,
        });
        expect(createFeedModeSection('feedSchedule', () => 'id-2').data).toEqual({});
        expect(createFeedModeSection('feedHeOrShe', () => 'id-3').data).toEqual({});
        expect(createFeedModeSection('feedPinned', () => 'id-4').data).toEqual({ photos: [] });
    });

    it("draws the Add sheet's picture of the prompt with the placeholder line", () => {
        expect(feedPreviewSection('feedPrompt', 'Show us').data).toEqual({ text: 'Show us' });
        expect(feedPreviewSection('feedSchedule', 'Show us').data).toEqual({});
    });

    it('makes sections the document takes', () => {
        const sections = FEED_MODE_SECTION_TYPES.map((type) => createFeedModeSection(type));
        const layout = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, ...sections] };
        expect(invitationDocumentSchema.safeParse(layout).success).toBe(true);
    });

    it('tells whether a layout holds a type, hidden or not', () => {
        const hidden = { ...createFeedModeSection('feedHeOrShe', () => 'h'), visible: false };
        expect(hasFeedSection([...defaultFeedLayout().sections, hidden], 'feedHeOrShe')).toBe(true);
        expect(hasFeedSection(defaultFeedLayout().sections, 'feedHeOrShe')).toBe(false);
    });

    it('changes a prompt, cut to 80 characters, and no other section', () => {
        const prompt = createFeedModeSection('feedPrompt', () => 'p');
        const layout = { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, prompt] };
        const typed = produce(layout, setFeedPromptText('p', 'x'.repeat(90)));
        expect((typed.sections[3].data as { text: string }).text).toHaveLength(80);
        expect(produce(layout, setFeedPromptText('feed-feedDetails', 'Hi'))).toBe(layout);
    });
});

const promptOf = (document: InvitationDocument) => document.sections.find((section) => section.type === 'feedPrompt');

describe('withFeedPromptText', () => {
    it('sets the prompt section text, trimmed and cut to 80, and shows it', () => {
        const start = defaultFeedLayout({ promptText: 'Η τούρτα' });
        const hidden = { ...start, sections: start.sections.map((section) => (section.type === 'feedPrompt' ? { ...section, visible: false } : section)) };
        const next = withFeedPromptText(hidden, `  ${'α'.repeat(90)}  `);
        const section = promptOf(next);
        expect(section?.type === 'feedPrompt' && section.data.text).toBe('α'.repeat(80));
        expect(section?.visible).toBe(true);
        expect(next.sections).toHaveLength(hidden.sections.length);
    });

    it('adds a shown prompt section last when the layout has none', () => {
        const start = defaultFeedLayout();
        const next = withFeedPromptText(start, 'Η τούρτα', () => 'new-id');
        const section = promptOf(next);
        expect(section?.id).toBe('new-id');
        expect(section?.visible).toBe(true);
        expect(section?.type === 'feedPrompt' && section.data.text).toBe('Η τούρτα');
        expect(next.sections).toHaveLength(start.sections.length + 1);
        expect(next.sections.at(-1)).toBe(section);
        expect(invitationDocumentSchema.safeParse(next).success).toBe(true);
    });

    it('leaves the input untouched', () => {
        const start = defaultFeedLayout({ promptText: 'Η τούρτα' });
        const before = JSON.stringify(start);
        withFeedPromptText(start, 'x');
        expect(JSON.stringify(start)).toBe(before);
    });
});

describe('the prompt as saved, on one line', () => {
    it('reads the saved prompt, hidden too, or nothing without one', () => {
        const start = defaultFeedLayout({ promptText: 'Η τούρτα' });
        const hidden = start.sections.map((section) => (section.type === 'feedPrompt' ? { ...section, visible: false } : section));
        expect(savedFeedPromptText(hidden)).toBe('Η τούρτα');
        expect(savedFeedPromptText(defaultFeedLayout().sections)).toBe('');
    });

    it('turns line breaks, with the spaces around them, into one space, and cuts to 80', () => {
        expect(oneLinePrompt('Η τούρτα \n\n  και ο χορός')).toBe('Η τούρτα και ο χορός');
        expect(oneLinePrompt('α'.repeat(90))).toBe('α'.repeat(80));
    });

    it('saves the prompt on one line', () => {
        const next = withFeedPromptText(defaultFeedLayout(), 'Η τούρτα\nκαι ο χορός\n', () => 'p');
        const section = promptOf(next);
        expect(section?.type === 'feedPrompt' && section.data.text).toBe('Η τούρτα και ο χορός');
    });
});
