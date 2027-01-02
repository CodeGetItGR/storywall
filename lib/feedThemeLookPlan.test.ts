import { describe, expect, it } from 'vitest';

import { defaultFeedLayout, PLAIN_FEED_STYLE, wallThemeDesign } from '@/lib/feedLayout';
import { feedModuleSection } from '@/lib/feedModuleBlocks';
import { hasThemeDesign } from '@/lib/feedThemeLook';
import { planFeedThemeSwitch, planFeedWallSwitch } from '@/lib/feedThemes';
import { PAGE_BACKGROUND } from '@/lib/feedThemeStyles';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { FeedModuleKey, InvitationSection } from '@/lib/invitation/sections';
import type { SectionStyle } from '@/lib/invitation/sectionStyle';

// What a theme switch stores for the invitation to draw: the backgrounds, title and frames its theme was designed with.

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
        expect(plain.data.titleStyle).toEqual({});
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

describe("a baptism's parents and godparents", () => {
    const parents = section('blank', slot('content'), { elements: [frame('fr-oval', 1.03), text('title', 'Νίκος'), frame('fr-round')] });
    const godparents = section('blank', slot('extra'), { elements: [picture('el-sun'), text('title', 'Οι νονοί μου')] });
    const theme = [section('top'), parents, godparents];

    it("take the theme's frames, drawing and backgrounds, in a valid layout", () => {
        const next = switched(layout(section('parentsPhoto'), section('godparents')), theme);
        expect(find(next, 'parentsPhoto').data).toMatchObject({
            parentA: { frame: { frameId: 'fr-oval', boxScale: 1.03, animation: 'float' } },
            parentB: { frame: { frameId: 'fr-round' } },
        });
        expect(find(next, 'godparents').data.decoration).toEqual({ image: { source: 'theme', assetId: 'el-sun' }, width: 340 });
        expect(backgroundOf(next, 'parentsPhoto')).toEqual(slot('content'));
        expect(backgroundOf(next, 'godparents')).toEqual(slot('extra'));
        expect(invitationDocumentSchema.safeParse(next).success).toBe(true);
    });

    it("go with the theme: the next one's, or none", () => {
        const once = switched(layout(section('parentsPhoto'), section('godparents')), theme);
        const moon = section('blank', slot('extra'), { elements: [picture('el-moon')] });
        expect(find(switched(once, [section('top'), parents, moon]), 'godparents').data.decoration?.image).toEqual({ source: 'theme', assetId: 'el-moon' });
        const plain = switched(once, [section('top')]);
        expect(find(plain, 'parentsPhoto').data.parentA.frame).toBeUndefined();
        expect(find(plain, 'godparents').data.decoration).toBeUndefined();
    });

    it("leave the frames to the couple's photos on a wedding", () => {
        const next = switched(layout(section('coupleProfiles'), section('parentsPhoto')), theme);
        expect(find(next, 'coupleProfiles').data.partnerA.frame?.frameId).toBe('fr-oval');
        expect(find(next, 'parentsPhoto').data.parentA.frame).toBeUndefined();
        expect(backgroundOf(next, 'parentsPhoto')).not.toEqual(slot('content'));
    });
});

describe("the sponsors' look", () => {
    const simple = section('weddingSponsorsSimple', slot('top'));
    const withDrawing = (assetId?: string) =>
        ({
            ...simple,
            textStyles: { sponsorsTitle: { size: 26, color: '#6B6333' } },
            data: { ...simple.data, ...(assetId && { decoration: { image: { source: 'theme', assetId }, width: 260 } }) },
        }) as InvitationSection;

    it("is the title's style and the drawing of the theme's own names", () => {
        const next = switched(layout(section('weddingSponsors')), [section('top'), withDrawing('el-leaf')]);
        expect(find(next, 'weddingSponsors').textStyles.sponsorsTitle).toEqual({ size: 26, color: '#6B6333' });
        expect(find(next, 'weddingSponsors').data.decoration).toMatchObject({ image: { assetId: 'el-leaf' }, width: 260 });
        expect(invitationDocumentSchema.safeParse(next).success).toBe(true);
        expect(find(switched(next, [section('top'), withDrawing()]), 'weddingSponsors').data.decoration).toBeUndefined();
    });
});

describe("the theme's schedule and its \"&\"", () => {
    const program = section('programIcons', slot('extra'), { textStyles: { title: { size: 30 } } } as Partial<InvitationSection>);
    const styled = { ...program, data: { ...program.data, programStyle: { iconColor: '#7A8450' } } } as InvitationSection;
    const block = feedModuleSection('schedule', () => 'Schedule');

    it('go on the Schedule block, and leave with the theme', () => {
        const next = switched(layout(block), [section('top'), styled]);
        expect(next.sections.at(-1)?.data).toEqual({ module: 'schedule', titleStyle: { size: 30 }, programStyle: { iconColor: '#7A8450' } });
        expect(invitationDocumentSchema.safeParse(next).success).toBe(true);
        expect(switched(next, [section('top')]).sections.at(-1)?.data).toEqual({ module: 'schedule' });
    });

    it("keep the space the theme leaves around the \"&\", in the body font", () => {
        const names = [text('title', 'Νίκος', { size: 48, marginBottom: 6 }), text('paragraph', '&', { size: 32, marginTop: 10 }), text('title', 'Άννα', { marginTop: -8 })];
        const cover = find(switched(layout(), [section('top', slot('auto'), { elements: names })]), 'feedCover');
        expect(cover.data.joinerStyle).toEqual({ size: 32, font: 'var(--body-font)', marginTop: 10, marginBottom: -8 });
        expect(find(switched(layout(), [section('top', slot('auto'), { elements: names.slice(0, 1) })]), 'feedCover').data.joinerStyle).toBeUndefined();
    });
});

describe("the heights of the designer's own sections", () => {
    const tall = section('faq');
    const theme = [section('top'), { ...tall, style: { ...tall.style, minHeight: 700 } } as InvitationSection];

    it('are left out', () => {
        expect(find(switched(layout(section('faq')), theme), 'faq').style.minHeight).toBeUndefined();
    });
});

describe('a theme picked since the finished look', () => {
    const styled = section('top', slot('auto'), { elements: [text('title', 'Νίκος', { size: 48 })] });
    const onWall = (document: InvitationDocument) => planFeedWallSwitch(document, wallThemeDesign(null), 'WEDDING', NO_IMAGES);

    it('is known by the title the switch stores, one without a style too, in a valid layout', () => {
        expect(hasThemeDesign(layout())).toBe(false);
        for (const top of [styled, section('top')]) {
            const next = switched(layout(), [top]);
            expect(hasThemeDesign(next)).toBe(true);
            expect(invitationDocumentSchema.safeParse(next).success).toBe(true);
        }
        expect(hasThemeDesign(switched(layout(), [section('faq')]))).toBe(true);
    });

    it('is gone with the theme, which leaves the plain page as it was', () => {
        const plain = onWall(layout(section('faq'), section('gift')));
        const back = onWall(switched(plain, [styled, section('faq', slot('extra'))]));
        expect(hasThemeDesign(back)).toBe(false);
        expect(back).toEqual(plain);
    });

    it("takes the theme's own title where its feed version has none", () => {
        const [cover, ...rest] = layout().sections;
        const version = { ...layout(), themeId: 'rose', sections: [{ ...cover, data: { ...cover.data, titleStyle: {} } } as InvitationSection, ...rest] };
        expect(find(switched(layout(), [styled], version), 'feedCover').data.titleStyle).toEqual({ size: 48 });
    });

    it("keeps the host's texts, photos, order and hidden sections, and adds none", () => {
        const gift = section('gift');
        const written = { ...gift, data: { ...gift.data, bank: 'Τράπεζα Αύρα' } } as InvitationSection;
        const photo: InvitationElement = { id: 'own', kind: 'image', image: { source: 'media', mediaId: 'm-own' }, width: 200 };
        const faq = { ...section('faq'), visible: false, elements: [photo] } as InvitationSection;
        const own = layout(written, faq);
        const next = switched(own, [styled, section('date'), section('faq', slot('top')), section('gift', slot('extra')), section('contact')]);
        expect(next.sections.map(({ id, visible }) => [id, visible])).toEqual(own.sections.map(({ id, visible }) => [id, visible]));
        expect(find(next, 'gift').data).toMatchObject({ bank: 'Τράπεζα Αύρα' });
        expect(find(next, 'faq').elements).toEqual([photo]);
    });
});
