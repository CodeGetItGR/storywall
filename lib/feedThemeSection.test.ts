import { describe, expect, it } from 'vitest';

import { circusTheme } from '@/components/designs/feed/designedFeedData';
import { defaultFeedLayout, PLAIN_FEED_STYLE } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import { feedThemeTarget, themedSection } from '@/lib/feedThemeSection';
import type { InvitationDocument } from '@/lib/invitation/document';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const made = (type: NewSectionType, patch: Partial<InvitationSection> = {}) => ({ ...createSection(type, 'WEDDING'), ...patch }) as InvitationSection;
const colored = (type: NewSectionType, color: string, title: string) => {
    const section = made(type, { textStyles: { title: { color: title } } } as Partial<InvitationSection>);
    return { ...section, style: { ...section.style, background: { kind: 'color', color } } } as InvitationSection;
};

const TARGET = {
    document: {
        ...defaultFeedLayout(),
        themeId: 'rose',
        sections: [made('top'), made('date'), colored('faq', '#efe9e1', '#6b6333'), colored('program', '#dfe6d8', '#6b6333')],
    },
    theme: SAMPLE_THEME,
    imageIds: new Set<string>(),
};

const layout = (...sections: InvitationSection[]): InvitationDocument => ({
    ...defaultFeedLayout(),
    sections: [...defaultFeedLayout().sections, ...sections],
});

// A section the host adds once the theme is on looks as it would have, had it been there when the theme was picked.
describe('themedSection', () => {
    it("takes the theme's look for its kind, and keeps its own content", () => {
        const faq = made('faq');
        const onTheme = planFeedThemeSwitch(layout(made('date')), TARGET, new Set());
        const added = themedSection(faq, onTheme, TARGET);
        const there = planFeedThemeSwitch(layout(made('date'), faq), TARGET, new Set()).sections.find(({ id }) => id === faq.id);
        expect(added).toEqual(there);
        expect(added.style.background).toEqual({ kind: 'color', color: '#efe9e1' });
        expect(added.data).toEqual(faq.data);
        expect(added.id).toBe(faq.id);
    });

    it("gives a tool's block the background the theme has for it", () => {
        const block = feedModuleSection('schedule');
        const onTheme = planFeedThemeSwitch(layout(), TARGET, new Set());
        const there = planFeedThemeSwitch(layout(block), TARGET, new Set()).sections.find(({ id }) => id === block.id);
        expect(there).not.toEqual({ ...block, style: PLAIN_FEED_STYLE });
        expect(themedSection(block, onTheme, TARGET)).toEqual(there);
    });

    it('leaves it as it is without a theme, and on a design made of files (KAN-363)', () => {
        const faq = made('faq');
        expect(themedSection(faq, layout(), null)).toBe(faq);
        expect(feedThemeTarget(circusTheme)).toBeNull();
    });
});
