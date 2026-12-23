import { describe, expect, it } from 'vitest';

import { defaultFeedLayout, PLAIN_FEED_STYLE, wallThemeDesign } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { planFeedThemeSwitch, planFeedWallSwitch } from '@/lib/feedThemes';
import { PAGE_BACKGROUND } from '@/lib/feedThemeStyles';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { FeedModuleKey, InvitationSection } from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';

// What a theme switch stores for a new event's invitation: the backgrounds, title and frames its theme was designed with.

type Background = SectionStyle['background'];
const slot = (name: 'auto' | 'top' | 'content' | 'extra'): Background => ({ kind: 'theme', slot: name });
const NO_IMAGES = new Set<string>();

function section(type: NewSectionType, background: Background = slot('auto'), extra: Partial<InvitationSection> = {}): InvitationSection {
    const made = createSection(type, 'WEDDING');
    return { ...made, style: { ...made.style, background }, ...extra } as InvitationSection;
}

let made = 0;
const text = (role: 'title' | 'paragraph', words: string, style = {}): InvitationElement => ({ id: `t-${made++}`, kind: 'text', role, text: words, style });
const picture = (assetId = 'el-leaf'): InvitationElement => ({ id: `p-${made++}`, kind: 'image', image: { source: 'theme', assetId }, width: 340 });
const frame = (frameId: string, boxScale = 1): InvitationElement => ({
    id: `f-${made++}`, kind: 'photoFrame', frameId, imageX: 50, imageY: 50, zoom: 1, boxScale, imageWidth: 0, imageHeight: 0, animation: 'float',
});

const [OVAL] = SAMPLE_THEME.frames;
const THEME = { ...SAMPLE_THEME, frames: [OVAL, { ...OVAL, id: 'fr-round' }] };

function layout(...sections: InvitationSection[]): InvitationDocument {
    return { ...defaultFeedLayout(), sections: [...defaultFeedLayout().sections, ...sections] };
}

function switched(current: InvitationDocument, sections: InvitationSection[], feedDocument?: InvitationDocument) {
    const document = { ...defaultFeedLayout(), themeId: 'rose', sections };
    return planFeedThemeSwitch(current, { document, theme: THEME, imageIds: NO_IMAGES, feedDocument }, NO_IMAGES);
}

const find = <T extends InvitationSection['type']>(document: InvitationDocument, type: T) =>
    document.sections.find((item) => item.type === type) as Extract<InvitationSection, { type: T }>;
const backgroundOf = (document: InvitationDocument, type: InvitationSection['type']) => find(document, type).style.background;

describe('the backgrounds a theme switch stores', () => {
    it('are the ones the designer picked, "auto" as the slot it stood for in the theme', () => {
        const next = switched(layout(section('date'), section('faq'), section('gift'), section('dressCode')), [
            section('top'),
            section('date'),
            section('faq'),
            section('gift', slot('extra')),
            section('dressCode', { kind: 'color', color: '#EFE9E1' }),
        ]);
        expect(backgroundOf(next, 'feedCover')).toEqual(slot('top'));
        expect(backgroundOf(next, 'date')).toEqual(slot('content'));
        expect(backgroundOf(next, 'faq')).toEqual(slot('top'));
        expect(backgroundOf(next, 'gift')).toEqual(slot('extra'));
        expect(backgroundOf(next, 'dressCode')).toEqual({ kind: 'color', color: '#EFE9E1' });
    });

    it("open on the theme's top background when the title is written for that one", () => {
        const olive = '#6B6333';
        const top = section('top', slot('content'), { elements: [text('title', 'Νίκος', { color: olive })] });
        const onTop = section('gift', slot('top'), { textStyles: { title: { color: olive } } } as Partial<InvitationSection>);
        const onContent = (color: string) => section('faq', slot('content'), { textStyles: { title: { color } } } as Partial<InvitationSection>);
        expect(backgroundOf(switched(layout(), [top, onContent('#FDF6E3'), onTop]), 'feedCover')).toEqual(slot('top'));
        expect(backgroundOf(switched(layout(), [top, onContent(olive), onTop]), 'feedCover')).toEqual(slot('content'));
    });

    it("are a kin's when the theme has no such section, and the page's when it has no kin", () => {
        const couple = section('blank', slot('extra'), { elements: [frame('fr-oval'), frame('fr-round')] });
        const next = switched(layout(section('coupleProfiles'), section('weddingSponsors'), section('contact'), section('faq')), [
            section('top'),
            section('blank', slot('top')),
            couple,
            section('weddingSponsorsSimple', slot('top')),
            section('coupleContact', slot('content')),
        ]);
        expect(backgroundOf(next, 'coupleProfiles')).toEqual(slot('extra'));
        expect(backgroundOf(next, 'weddingSponsors')).toEqual(slot('top'));
        expect(backgroundOf(next, 'contact')).toEqual(slot('content'));
        expect(backgroundOf(next, 'faq')).toEqual(PAGE_BACKGROUND);
    });

    it("give a tool's block the theme's for the section it stands for", () => {
        const block = (module: FeedModuleKey) => feedModuleSection(module, () => module);
        const next = switched(layout(block('schedule'), block('wishlist'), block('wishbook')), [
            section('programIcons', slot('extra')),
            section('gift', slot('content')),
        ]);
        expect(next.sections.slice(-3).map((item) => item.style)).toEqual([
            { ...PLAIN_FEED_STYLE, background: slot('extra') },
            { ...PLAIN_FEED_STYLE, background: slot('content') },
            PLAIN_FEED_STYLE,
        ]);
    });

    it("come from the theme's own sections where its feed version has none", () => {
        const version = { ...layout(section('faq', { kind: 'color', color: '#00AA00' }), section('gift')), themeId: 'rose' };
        const next = switched(layout(section('faq'), section('gift')), [section('faq', slot('top')), section('gift', slot('extra'))], version);
        expect(backgroundOf(next, 'faq')).toEqual({ kind: 'color', color: '#00AA00' });
        expect(backgroundOf(next, 'gift')).toEqual(slot('extra'));
    });
});

describe("the theme's title on the cover", () => {
    const top = section('top', slot('auto'), {
        elements: [picture(), frame('fr-oval', 1.4), text('title', 'Νικηφόρος', { size: 48, align: 'center', color: '#D7C5AD', marginBottom: -12 }), text('paragraph', '&', { size: 32 }), text('title', 'Καλλιόπη'), picture()],
    });

    it('keeps its style without the margins, and the pictures at their side of the frame', () => {
        const cover = find(switched(layout(), [top]), 'feedCover');
        expect(cover.data.titleStyle).toEqual({ size: 48, color: '#D7C5AD' });
        expect(cover.elements.map((element) => element.kind)).toEqual(['image', 'photoFrame', 'image']);
    });

    it('makes way for the next theme\'s, and goes on the wall', () => {
        const once = switched(layout(), [top]);
        const again = find(switched(once, [top]), 'feedCover');
        expect(again.elements).toEqual(find(once, 'feedCover').elements);
        const plain = find(switched(once, [section('top')]), 'feedCover');
        expect(plain.data.titleStyle).toBeUndefined();
        expect(plain.elements.map((element) => element.kind)).toEqual(['photoFrame']);
        const wall = find(planFeedWallSwitch(once, wallThemeDesign(null), 'WEDDING', NO_IMAGES), 'feedCover');
        expect(wall.data.titleStyle).toBeUndefined();
        expect(wall.elements).toEqual([]);
    });
});

describe("the frames of the couple's photos", () => {
    const couple = (first: string, second: string) => section('blank', slot('content'), { elements: [frame(first, 1.03), text('title', 'Άγγελος'), frame(second)] });

    it("are the theme's own, one each, and a valid layout", () => {
        const next = switched(layout(section('coupleProfiles')), [section('top'), couple('fr-oval', 'fr-round')]);
        expect(find(next, 'coupleProfiles').data).toMatchObject({
            partnerA: { frame: { frameId: 'fr-oval', boxScale: 1.03, animation: 'float' } },
            partnerB: { frame: { frameId: 'fr-round', boxScale: 1, animation: 'float' } },
        });
        expect(invitationDocumentSchema.safeParse(next).success).toBe(true);
    });

    it("go with the theme: none on one without them, nor on the wall", () => {
        const framed = switched(layout(section('coupleProfiles')), [couple('fr-oval', 'fr-round')]);
        expect(find(switched(framed, [section('top')]), 'coupleProfiles').data.partnerA.frame).toBeUndefined();
        expect(find(switched(framed, [couple('gone', '')]), 'coupleProfiles').data.partnerA.frame).toBeUndefined();
        expect(find(planFeedWallSwitch(framed, wallThemeDesign(null), 'WEDDING', NO_IMAGES), 'coupleProfiles').data.partnerB.frame).toBeUndefined();
    });
});
