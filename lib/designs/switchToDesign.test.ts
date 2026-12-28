import { describe, expect, it } from 'vitest';

import { circusLayout, circusSections, saved } from '@/components/designs/feed/designedFeedData';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import type { DesignPack } from '@/lib/designs/format';
import { planDesignSwitch } from '@/lib/designs/switchToDesign';
import { WALL_THEME_ID, wallThemeDesign } from '@/lib/feedLayout';
import { planFeedThemeSwitch, planFeedWallSwitch } from '@/lib/feedThemes';
import { type InvitationDocument, invitationDocumentSchema } from '@/lib/invitation/document';
import type { InvitationElement } from '@/lib/invitation/elements';
import { createSection, type NewSectionType } from '@/lib/invitation/newSection';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const pack = keptDesign.pack!;
const CIRCUS = { pack, themeId: 'design-circus', eventType: 'BAPTISM' };
const { game: _, ...others } = pack.sections;
const CALM = { ...CIRCUS, themeId: 'design-calm', pack: { ...pack, sections: others } as DesignPack };

const NONE = new Set<string>();
const OLD = new Set(['old-photo', 'old-page']);
const on = (sections: InvitationSection[], more: Partial<InvitationDocument> = {}) =>
    invitationDocumentSchema.parse({ ...(circusLayout().document as InvitationDocument), themeId: WALL_THEME_ID, sections, ...more });
const types = ({ sections }: InvitationDocument) => sections.map(({ type }) => type);
const ofType = ({ sections }: InvitationDocument, type: string) => sections.find((section) => section.type === type)!;
const media = (mediaId: string) => ({ source: 'media' as const, mediaId });

// A painted theme's own invitation, with a picture behind each section and one of its photos in the gallery.
const painted = (kinds: NewSectionType[]) => ({
    document: {
        ...on([]),
        themeId: 'rose',
        sections: kinds.map((type) => {
            const section = createSection(type, 'BAPTISM');
            return { ...section, style: { ...section.style, background: { kind: 'image', image: media('old-page') } } } as InvitationSection;
        }),
    },
    theme: SAMPLE_THEME,
    imageIds: OLD,
});
const PAINTED = painted(['top', 'invitation', 'countdown', 'parentsPhoto', 'godparents', 'locations', 'gallery', 'gift', 'rsvp']);

const COVER = circusLayout().document as InvitationDocument;
// A baptism with every section on, as its host left it.
const FULL = on([ofType(COVER, 'feedCover'), ...circusSections(), saved('faq'), ofType(COVER, 'feedRsvp')]);
// What a host put in: words, lists, photos, the order, what is hidden, and their wording of a design's own words.
const own = ({ sections }: InvitationDocument) => sections.map(({ id, type, visible, data, texts }) => ({ id, type, visible, data, texts }));

describe('planDesignSwitch', () => {
    it("is the design's, and a layout the server takes", () => {
        const picked = planDesignSwitch(FULL, CIRCUS, NONE);
        expect(picked.themeId).toBe('design-circus');
        expect(invitationDocumentSchema.parse(picked)).toEqual(picked);
    });

    it('keeps all a host put in', () => {
        const worded = {
            ...FULL,
            sections: FULL.sections.map((section) =>
                section.type === 'invitation' ? { ...section, visible: false, texts: { heading: 'Δικό μας' } } : section,
            ),
        };
        expect(own(planDesignSwitch(worded as InvitationDocument, CIRCUS, NONE))).toEqual(own(worded as InvitationDocument));
    });

    it("leaves the last theme's pictures, text looks and page colour behind", () => {
        const before = planFeedThemeSwitch(FULL, PAINTED, NONE);
        const gallery = ofType(before, 'gallery');
        if (gallery.type === 'gallery') gallery.data.images.push(media('old-photo'));
        ofType(before, 'invitation').textStyles = { text: { fontSize: 40 } } as never;
        before.overrides = { backgroundColor: '#112233', textColor: '#445566' };
        const picked = planDesignSwitch(before, CIRCUS, OLD);
        expect(JSON.stringify(picked)).not.toMatch(/old-/);
        expect(picked.overrides).toEqual({});
        for (const { textStyles, elements, style } of picked.sections) {
            expect(textStyles).toEqual({});
            expect(elements.filter(({ kind }) => kind === 'image' || kind === 'photoFrame')).toEqual([]);
            expect(style.background.kind).not.toBe('image');
        }
    });

    describe('photos in a frame', () => {
        const frame = (id: string, mediaId?: string): InvitationElement =>
            ({
                id,
                kind: 'photoFrame',
                frameId: 'frame-1',
                imageX: 50,
                imageY: 50,
                zoom: 1,
                boxScale: 1,
                imageWidth: 0,
                imageHeight: 0,
                animation: 'none',
                ...(mediaId && { photo: media(mediaId) }),
            }) as InvitationElement;
        const text = { id: 'words', kind: 'text', role: 'paragraph', text: 'Γεια', style: {} } as InvitationElement;
        const holding = (...elements: InvitationElement[]) =>
            on([ofType(COVER, 'feedCover'), saved('blank', {}, { elements }), ofType(COVER, 'feedRsvp')]);
        const photos = (document: InvitationDocument) =>
            document.sections.flatMap((section) => (section.type === 'photo' ? [section.data.photo] : []));

        it("becomes a photo section in the same place when it is the host's", () => {
            const picked = planDesignSwitch(holding(frame('a', 'mine'), frame('b', 'mine-too')), CALM, OLD);
            expect(types(picked)).toEqual(['feedCover', 'photo', 'photo', 'feedRsvp']);
            expect(photos(picked)).toEqual([media('mine'), media('mine-too')]);
        });

        it('follows what else the section holds', () => {
            const picked = planDesignSwitch(holding(text, frame('a', 'mine')), CALM, OLD);
            expect(types(picked)).toEqual(['feedCover', 'blank', 'photo', 'feedRsvp']);
            expect(ofType(picked, 'blank').elements).toEqual([text]);
        });

        it("goes with its frame when it is the theme's, or empty", () => {
            expect(types(planDesignSwitch(holding(frame('a', 'old-photo'), frame('b')), CALM, OLD))).toEqual(['feedCover', 'feedRsvp']);
        });

        it("leaves the host's own picture beside a frame where it is, and takes the theme's", () => {
            const picture = (id: string, image: object) => ({ id, kind: 'image', image, width: 200 }) as InvitationElement;
            const own = picture('own', media('mine'));
            const theirs = [picture('art', { source: 'theme', assetId: 'leaf' }), picture('copy', media('old-photo'))];
            const picked = planDesignSwitch(holding(own, ...theirs, frame('a', 'old-photo')), CALM, OLD);
            expect(types(picked)).toEqual(['feedCover', 'blank', 'feedRsvp']);
            expect(ofType(picked, 'blank').elements).toEqual([own]);
            expect(types(planDesignSwitch(holding(...theirs, frame('a', 'old-photo')), CALM, OLD))).toEqual(['feedCover', 'feedRsvp']);
        });

        it('stays for members only in a section that was', () => {
            const before = holding(frame('a', 'mine'));
            expect(ofType(planDesignSwitch(before, CALM, OLD), 'photo')).not.toHaveProperty('membersOnly');
            ofType(before, 'blank').membersOnly = true;
            expect(ofType(planDesignSwitch(before, CALM, OLD), 'photo').membersOnly).toBe(true);
        });

        it('stays hidden in a hidden section', () => {
            const before = holding(frame('a', 'mine'));
            ofType(before, 'blank').visible = false;
            expect(ofType(planDesignSwitch(before, CALM, OLD), 'photo').visible).toBe(false);
        });
    });

    describe('the game', () => {
        const without = (...left: string[]) => on(FULL.sections.filter(({ type }) => type !== 'game' && !left.includes(type)));
        const follows = (document: InvitationDocument) => types(document)[types(document).indexOf('game') - 1];

        it("is added where the design's page has it", () => {
            expect(follows(planDesignSwitch(without(), CIRCUS, NONE))).toBe('locations');
            expect(follows(planDesignSwitch(without('locations'), CIRCUS, NONE))).toBe('feedModule');
            const short = on([ofType(COVER, 'feedCover'), saved('faq'), ofType(COVER, 'feedRsvp')]);
            expect(types(planDesignSwitch(short, CIRCUS, NONE))).toEqual(['feedCover', 'game', 'faq', 'feedRsvp']);
        });

        it('is not added twice, nor by a design without one', () => {
            expect(types(planDesignSwitch(FULL, CIRCUS, NONE)).filter((type) => type === 'game')).toHaveLength(1);
            expect(types(planDesignSwitch(without(), CALM, NONE))).not.toContain('game');
        });

        it.each([
            ['a wall theme', (document: InvitationDocument) => planFeedWallSwitch(document, wallThemeDesign(null), 'BAPTISM', NONE)],
            ['a painted theme', (document: InvitationDocument) => planFeedThemeSwitch(document, PAINTED, NONE)],
            ['a design without one', (document: InvitationDocument) => planDesignSwitch(document, CALM, NONE)],
        ])('is hidden on %s, and back in its place on the next design', (_name, leave) => {
            const left = leave(planDesignSwitch(FULL, CIRCUS, NONE));
            expect(ofType(left, 'game')).toMatchObject({ visible: false, hiddenByTheme: true });
            const back = planDesignSwitch(left, CIRCUS, OLD);
            expect(ofType(back, 'game').visible).toBe(true);
            expect(ofType(back, 'game')).not.toHaveProperty('hiddenByTheme');
            expect(types(back)).toEqual(types(FULL));
        });

        it('stays hidden when the host hid it', () => {
            const hidden = {
                ...FULL,
                sections: FULL.sections.map((section) => (section.type === 'game' ? { ...section, visible: false } : section)),
            } as InvitationDocument;
            const left = planFeedWallSwitch(hidden, wallThemeDesign(null), 'BAPTISM', NONE);
            expect(ofType(planDesignSwitch(left, CIRCUS, NONE), 'game').visible).toBe(false);
        });
    });

    it.each([
        ['painted', (document: InvitationDocument) => planFeedThemeSwitch(document, PAINTED, NONE)],
        ['wall', (document: InvitationDocument) => planFeedWallSwitch(document, wallThemeDesign(null), 'BAPTISM', NONE)],
    ])('%s to the circus and back loses nothing a host put in', (_name, pick) => {
        const start = pick(on(FULL.sections.filter(({ type }) => type !== 'game')));
        const back = pick(planDesignSwitch(start, CIRCUS, OLD));
        expect(own({ ...back, sections: back.sections.filter(({ type }) => type !== 'game') })).toEqual(own(start));
    });
});
