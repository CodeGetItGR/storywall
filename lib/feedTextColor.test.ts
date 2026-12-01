import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import { createFeedModeSection, setFeedPromptText } from '@/lib/feedSections';
import { feedTextColor, feedTextColorStyle, setFeedTextColor, takesFeedTextColor } from '@/lib/feedTextColor';
import { invitationDocumentSchema } from '@/lib/invitation/document';

function layout() {
    const base = defaultFeedLayout();
    return {
        ...base,
        sections: [
            ...base.sections,
            createFeedModeSection('feedPrompt', () => 'prompt'),
            createFeedModeSection('feedSchedule', () => 'schedule'),
            createFeedModeSection('feedPinned', () => 'pinned'),
        ],
    };
}

describe('feed text colour', () => {
    it('is offered on the cover, Description and the feed sections with text', () => {
        expect(['feedCover', 'feedDescription', 'feedSchedule', 'feedPrompt', 'feedHeOrShe'].every((type) => takesFeedTextColor(type as never))).toBe(
            true,
        );
        expect(takesFeedTextColor('feedPinned')).toBe(false);
        expect(takesFeedTextColor('feedRsvp')).toBe(false);
        expect(takesFeedTextColor('feedModule')).toBe(false);
        expect(takesFeedTextColor('faq')).toBe(false);
    });

    it('sets and clears a colour the document takes', () => {
        const start = layout();
        const cover = start.sections.find((section) => section.type === 'feedCover')!;
        const colored = produce(start, setFeedTextColor(cover.id, '#AA3355'));
        const coloredCover = colored.sections.find((section) => section.id === cover.id);
        expect(feedTextColor(coloredCover)).toBe('#AA3355');
        expect(invitationDocumentSchema.safeParse(colored).success).toBe(true);

        const cleared = produce(colored, setFeedTextColor(cover.id, undefined));
        expect(feedTextColor(cleared.sections.find((section) => section.id === cover.id))).toBeUndefined();
        expect(cleared.sections.find((section) => section.id === cover.id)?.data).toEqual({});
    });

    it('leaves blocks without text alone', () => {
        const start = layout();
        expect(produce(start, setFeedTextColor('pinned', '#AA3355'))).toBe(start);
    });

    it("keeps the prompt's colour when its line changes", () => {
        const colored = produce(layout(), setFeedTextColor('prompt', '#AA3355'));
        const typed = produce(colored, setFeedPromptText('prompt', 'Dance'));
        expect(typed.sections.find((section) => section.id === 'prompt')?.data).toEqual({ text: 'Dance', textColor: '#AA3355' });
    });

    it("turns the page's text colours into the host's", () => {
        expect(feedTextColorStyle(undefined)).toBeUndefined();
        expect(feedTextColorStyle('#112233')).toMatchObject({
            color: '#112233',
            '--ink': '#112233',
            '--page-ink': '#112233',
            '--event-title': '#112233',
        });
    });
});
