import { describe, expect, it } from 'vitest';

import { feedCoverLook, feedCoverText } from '@/lib/feedCoverLook';
import type { InvitationElement } from '@/lib/invitation/elements';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const plain = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, () => undefined);
const themed: RenderContext = { ...plain, themeLook: { autoSlots: new Map(), slotText: {} } };

const picture = (id: string) => ({ id, kind: 'image', image: { source: 'theme', assetId: 'el-leaf' } }) as unknown as InvitationElement;
const frame = SAMPLE_SECTIONS.photoFrame.elements[0] as InvitationElement;
const cover = (data: object = {}, elements: InvitationElement[] = []) => ({ ...SAMPLE_SECTIONS.feedCover, data, elements }) as InvitationSection;

describe('feedCoverLook', () => {
    it('is off outside the finished look, and on any other section', () => {
        expect(feedCoverLook(cover(), plain)).toBeNull();
        expect(feedCoverLook(SAMPLE_SECTIONS.date as InvitationSection, themed)).toBeNull();
    });

    it("writes the title as the theme does, its size apart so a long name can shrink", () => {
        const look = feedCoverLook(cover({ titleStyle: { size: 60, color: '#d6c36f' } }), themed);
        expect(look?.titleSize).toBe(60);
        expect(look?.title).toMatchObject({ color: '#d6c36f' });
        expect(look?.title.fontSize).toBeUndefined();
    });

    it("has a size and the section's colour on a theme that names none", () => {
        const look = feedCoverLook(cover(), themed);
        expect(look?.titleSize).toBe(40);
        expect(look?.title.color).toBeTruthy();
    });

    it('writes the "&" against the title\'s size, so both shrink together', () => {
        const joiner = (data: object) => feedCoverLook(cover(data), themed)?.joiner;
        expect(joiner({ titleStyle: { size: 60 }, joinerStyle: { size: 30, marginTop: 4 } })).toMatchObject({ fontSize: '0.500em', marginTop: '4px' });
        expect(joiner({ titleStyle: { size: 60 } })?.fontSize).toBe('0.667em');
    });

    it("draws the theme's pictures on their side of the frame", () => {
        const look = feedCoverLook(cover({}, [picture('a'), frame, picture('b')]), themed);
        expect(look?.above.map(({ id }) => id)).toEqual(['a']);
        expect(look?.below.map(({ id }) => id)).toEqual(['b']);
    });

    it('draws every picture below without a frame', () => {
        expect(feedCoverLook(cover({}, [picture('a')]), themed)?.below.map(({ id }) => id)).toEqual(['a']);
    });
});

describe('feedCoverText', () => {
    it("is the theme's own colour and font on a cover that names none", () => {
        expect(feedCoverText(cover(), themed)).toEqual({ color: themed.textColor, font: themed.titleFont });
        expect(feedCoverText(cover({ titleStyle: { font: 'inherit' } }), themed).font).toBe(themed.titleFont);
    });

    it("is the title's own colour and font, only in the finished look", () => {
        const own = cover({ titleStyle: { color: '#7a5c61', font: 'Caveat,cursive' } });
        expect(feedCoverText(own, themed)).toEqual({ color: '#7a5c61', font: 'Caveat,cursive' });
        expect(feedCoverText(own, plain)).toEqual({ color: plain.textColor, font: plain.titleFont });
    });
});
