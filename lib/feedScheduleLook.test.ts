import { describe, expect, it } from 'vitest';

import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { feedScheduleLook, scheduleSubtitle, sessionIcon } from '@/lib/feedScheduleLook';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';

const plain = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, () => undefined);
const themed: RenderContext = { ...plain, themeLook: { autoSlots: new Map(), slotText: {} } };
const block = (module: 'schedule' | 'wishbook') => feedModuleSection(module, () => module);

describe('feedScheduleLook', () => {
    it("is off outside a new event's invitation, and for any other tool", () => {
        expect(feedScheduleLook(block('schedule'), 1, plain)).toBeNull();
        expect(feedScheduleLook(block('wishbook'), 1, themed)).toBeNull();
    });

    it("writes the heading in the theme's size, else in the originals' own", () => {
        const schedule = block('schedule');
        expect(feedScheduleLook(schedule, 1, themed)?.heading.fontSize).toContain('28px');
        const sized = { ...schedule, data: { module: 'schedule', titleStyle: { size: 36 } } } as typeof schedule;
        expect(feedScheduleLook(sized, 1, themed)?.heading.fontSize).toContain('36px');
    });
});

describe('scheduleSubtitle', () => {
    it('has a line for weddings and baptisms only', () => {
        expect([scheduleSubtitle('WEDDING'), scheduleSubtitle('BAPTISM'), scheduleSubtitle('BIRTHDAY')]).toEqual(['programSubtitle', 'programSubtitleBaptism', null]);
    });
});

describe('sessionIcon', () => {
    const kind = (title: string, more = {}) => ({ title, isMain: false, isSecondary: false, ...more });

    it("goes by the session's name, then by what it is", () => {
        expect(sessionIcon(kind('Party'), 'WEDDING')).not.toBe('stars');
        expect(sessionIcon(kind('Xyz', { isMain: true }), 'WEDDING')).toBe('church');
        expect(sessionIcon(kind('Xyz', { isSecondary: true }), 'WEDDING')).toBe('dinner');
        expect(sessionIcon(kind('Xyz'), 'WEDDING')).toBe('stars');
        expect(sessionIcon(kind('Xyz', { isMain: true }), 'BIRTHDAY')).toBe('stars');
    });
});
