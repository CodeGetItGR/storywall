import { describe, expect, it } from 'vitest';

import { resolveAutoSlots, slotTextColors } from '@/lib/feedThemeLook';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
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

    it("gives the second of two neighbours on the same picture another of the theme's", () => {
        const slots = resolveAutoSlots([on('faq', slot('top')), on('gift', slot('content')), on('contact', slot('content'))], THREE);
        expect([...slots]).toEqual([['contact', 'top']]);
    });

    it('keeps the one after a changed neighbour where its theme has it', () => {
        const slots = resolveAutoSlots([on('faq', slot('top')), on('gift', slot('top')), on('contact', slot('top'))], THREE);
        expect([...slots]).toEqual([['gift', 'content']]);
    });

    it('sees two backgrounds with one picture as the same', () => {
        const same = { ...THREE, backgrounds: { ...THREE.backgrounds, extra: THREE.backgrounds.content } };
        const slots = resolveAutoSlots([on('faq', slot('content')), on('gift', slot('extra'))], same);
        expect([...slots]).toEqual([['gift', 'top']]);
    });

    it('leaves neighbours on one plain colour, which join without a line', () => {
        const plain = { ...SAMPLE_THEME, backgrounds: { ...SAMPLE_THEME.backgrounds, top: {}, content: {}, extra: {} } } as typeof SAMPLE_THEME;
        expect(resolveAutoSlots([on('faq', slot('content')), on('gift', slot('content'))], plain).size).toBe(0);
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
