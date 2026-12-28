import { describe, expect, it } from 'vitest';

import { defaultFeedLayout } from '@/lib/feedLayout';
import { designThemeLook, resolveAutoSlots, slotTextColors } from '@/lib/feedThemeLook';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { buildRenderContext, sectionTextCtx } from '@/lib/invitation/render';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';

const AUTO = { kind: 'theme', slot: 'auto' } as const;
const slot = (name: 'top' | 'content' | 'extra') => ({ kind: 'theme', slot: name }) as const;

function on(type: NewSectionType, background: SectionStyle['background'], color?: string): InvitationSection {
    const section = createSection(type, 'WEDDING', () => type);
    return { ...section, id: type, style: { ...section.style, background }, textStyles: color ? { title: { color } } : {} } as InvitationSection;
}

const THREE = { ...SAMPLE_THEME, backgrounds: { ...SAMPLE_THEME.backgrounds, extra: { ...SAMPLE_THEME.backgrounds.extra, desktop: { mediaId: 'm-extra' } } } };

describe('resolveAutoSlots', () => {
    it('alternates sections with no background of their own', () => {
        const slots = resolveAutoSlots([on('faq', AUTO), on('gift', AUTO), on('contact', AUTO)], SAMPLE_THEME);
        expect([...slots]).toEqual([['faq', 'content'], ['gift', 'top'], ['contact', 'content']]);
    });

    it('takes a background neither neighbour has', () => {
        const slots = resolveAutoSlots([on('faq', slot('content')), on('gift', AUTO), on('contact', slot('top'))], THREE);
        expect([...slots]).toEqual([['gift', 'extra']]);
    });

    it('differs at least from the section above when the theme has only two', () => {
        const slots = resolveAutoSlots([on('faq', slot('content')), on('gift', AUTO), on('contact', slot('top'))], SAMPLE_THEME);
        expect(slots.get('gift')).toBe('top');
    });

    it('treats a block saved without a look as one with no background of its own', () => {
        const slots = resolveAutoSlots([on('faq', slot('content')), on('gift', { kind: 'color', color: 'transparent' })], SAMPLE_THEME);
        expect(slots.get('gift')).toBe('top');
    });

    it('alternates a theme with one picture by its colours', () => {
        const one = { ...SAMPLE_THEME, backgrounds: { ...SAMPLE_THEME.backgrounds, top: SAMPLE_THEME.backgrounds.content } };
        expect([...resolveAutoSlots([on('faq', AUTO), on('gift', AUTO)], one).values()]).toEqual(['content', 'top']);
    });
});

describe('slotTextColors', () => {
    it("is the colour most of the theme's texts have on each background", () => {
        const sections = [on('faq', slot('top'), '#D7C5AD'), on('gift', slot('top'), '#D7C5AD'), on('contact', slot('top'), '#FFFFFF'), on('dressCode', slot('content'), '#9A6A28'), on('gallery', { kind: 'color', color: '#FFFFFF' }, '#111111')];
        expect(slotTextColors({ sections })).toEqual({ top: '#D7C5AD', content: '#9A6A28' });
    });
});

// A design made of files (KAN-363).
describe('designThemeLook', () => {
    const base = buildRenderContext(defaultFeedLayout(), SAMPLE_THEME, () => undefined);
    const readable = (page: string, background: SectionStyle['background'], color: string) => {
        const ctx = { ...base, ownBackgrounds: true, ...designThemeLook(page) };
        expect(ctx.ownBackgrounds).toBeUndefined();
        return sectionTextCtx(on('faq', background), 1, ctx).readable!(color);
    };

    it("reads every text against the design's page colour, whatever background a section kept", () => {
        for (const background of [AUTO, slot('extra'), { kind: 'color', color: '#111111' } as const]) {
            expect(readable('#fffaf0', background, '#222222')).toBe('#222222');
            // Too pale for that page.
            expect(readable('#fffaf0', background, '#fff3c4')).not.toBe('#fff3c4');
        }
        expect(readable('#101820', AUTO, '#fff3c4')).toBe('#fff3c4');
    });
});
