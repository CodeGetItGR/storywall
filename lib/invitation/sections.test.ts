import { describe, expect, it } from 'vitest';

import { createSection } from '@/lib/invitation/newSection';
import { isFeedModeSectionType, isFeedSectionType, isSaveMyDateSectionType, sectionSchema } from '@/lib/invitation/sections';

describe('kinds of section', () => {
    it('tells the fixed feed blocks, the feed sections and the Save my date sections apart', () => {
        expect(['feedCover', 'feedRsvp'].every((type) => isFeedSectionType(type as never))).toBe(true);
        expect(isFeedSectionType('feedPrompt')).toBe(false);
        expect(['feedSchedule', 'feedPrompt', 'feedHeOrShe'].every((type) => isFeedModeSectionType(type as never))).toBe(true);
        expect(isSaveMyDateSectionType('faq')).toBe(true);
        expect(isSaveMyDateSectionType('feedPrompt')).toBe(false);
        expect(isSaveMyDateSectionType('feedHeOrShe')).toBe(false);
        expect(isSaveMyDateSectionType('feedDescription')).toBe(false);
        expect(isSaveMyDateSectionType('feedModule')).toBe(false);
        expect(isFeedModeSectionType('feedPinned')).toBe(true);
        expect(isSaveMyDateSectionType('feedPinned')).toBe(false);
    });
});

describe('KAN-326 schema fields', () => {
    const ornament = { image: { source: 'theme', assetId: 'el-leaf' }, width: 220 } as const;

    it.each(['coupleProfiles', 'weddingSponsors', 'parentsPhoto', 'godparents'] as const)("lets %s keep the theme's ornament", (type) => {
        const section = createSection(type, 'WEDDING');
        expect(sectionSchema.safeParse({ ...section, data: { ...section.data, decoration: ornament } }).success).toBe(true);
        expect(sectionSchema.safeParse(section).success).toBe(true);
    });

    it("lets the feed's cover keep where the frame's photo sits", () => {
        // A bare section's own keys, as the cover block's.
        const cover = { ...createSection('blank', 'WEDDING'), type: 'feedCover', name: 'feedCover' };
        const framePhoto = { coverMediaId: 'media-1', imageX: 40, imageY: 60, zoom: 1.4, imageWidth: 1200, imageHeight: 800 };
        expect(sectionSchema.safeParse({ ...cover, data: { framePhoto } }).success).toBe(true);
        expect(sectionSchema.safeParse({ ...cover, data: { framePhoto: { ...framePhoto, frameId: 'f1' } } }).success).toBe(false);
        expect(sectionSchema.safeParse({ ...cover, data: { framePhoto: { ...framePhoto, zoom: 11 } } }).success).toBe(false);
    });
});
