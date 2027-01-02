import { describe, expect, it } from 'vitest';

import { feedToolsRoom } from '@/lib/feedToolsRoom';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';

const room = (type: SectionType, style: { paddingY?: number; minHeight?: number } = {}) =>
    feedToolsRoom({ type, style: { ...SAMPLE_SECTIONS.date.style, paddingY: undefined, minHeight: undefined, ...style } } as InvitationSection);

describe('feedToolsRoom', () => {
    it('makes room for the tools over a section of its own height', () => {
        expect(room('date')).toEqual({ padding: 72, extra: 16, minHeight: 196 });
    });

    it('keeps a saved height as guests see it, plus the room', () => {
        expect(room('date', { minHeight: 400, paddingY: 30 })).toEqual({ padding: 72, extra: 42, minHeight: 442 });
    });

    it('keeps a larger saved padding, with no extra room', () => {
        expect(room('invitation', { minHeight: 500, paddingY: 120 })).toEqual({ padding: 120, extra: 0, minHeight: 500 });
    });

    it('leaves a photo its own height: its picture sets it', () => {
        expect(room('photo', { minHeight: 300 })).toEqual({ padding: 72, extra: 72 });
        expect(room('photoFrame', { paddingY: 100 })).toEqual({ padding: 100, extra: 0, minHeight: 180 });
    });

    it('reads the footer by its own box', () => {
        expect(room('footer')).toEqual({ padding: 72, extra: 62, minHeight: 106 });
    });
});
