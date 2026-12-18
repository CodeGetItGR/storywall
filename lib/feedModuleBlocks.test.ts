import { describe, expect, it } from 'vitest';

import type { EventDetailResponseDto, EventModuleResponseDto, FeedLayoutDto } from '@/lib/api/types';
import { defaultFeedLayout, WALL_THEME_ID } from '@/lib/feedLayout';
import {
    feedLayoutDrawsModule,
    feedLayoutTypographyPresetId,
    feedModuleSection,
    feedModuleToolHref,
    feedScheduleEditorHref,
    layoutHasModule,
    moduleOfBlock,
} from '@/lib/feedModuleBlocks';
import { SAMPLE_THEME } from '@/lib/invitation/samples';

describe('module blocks', () => {
    it('build a plain block for one module', () => {
        const section = feedModuleSection('wishbook', () => 'id-1');
        expect(section).toMatchObject({ id: 'id-1', type: 'feedModule', visible: true, data: { module: 'wishbook' } });
        expect(moduleOfBlock(section)).toBe('wishbook');
    });

    it("open each module's tool", () => {
        expect(feedScheduleEditorHref('e1')).toBe('/events/e1/tools/schedule?section=schedule');
        expect(feedModuleToolHref('e1', 'wishbook')).toBe('/events/e1/tools/wishbook');
        expect(feedModuleToolHref('e1', 'wishlist')).toBe('/events/e1/tools/gifts');
        expect(feedModuleToolHref('e1', 'he_or_she')).toBe('/events/e1/tools/he-or-she');
    });

    it('know which modules a layout already holds', () => {
        const layout = defaultFeedLayout();
        expect(layoutHasModule(layout, 'rsvp')).toBe(true);
        expect(layoutHasModule(layout, 'playlist')).toBe(false);
        const withPlaylist = { ...layout, sections: [...layout.sections, feedModuleSection('playlist', () => 'p')] };
        expect(layoutHasModule(withPlaylist, 'playlist')).toBe(true);
    });
});

describe('feedLayoutDrawsModule', () => {
    const smd = { moduleKey: 'save_my_date', isAvailable: true } as EventModuleResponseDto;
    const event = (modules: EventModuleResponseDto[], endAt: string | null = null) =>
        ({ modules, schedule: { endAt } }) as Pick<EventDetailResponseDto, 'modules' | 'schedule'>;
    const layout = (visible: boolean) => {
        const document = defaultFeedLayout();
        document.sections.push({ ...feedModuleSection('gallery', () => 'g'), visible });
        return { document, revision: 1 } as unknown as FeedLayoutDto;
    };

    it('is true for a shown block on a Save my date event, after the event too (KAN-323)', () => {
        expect(feedLayoutDrawsModule(layout(true), event([smd]), 'gallery')).toBe(true);
        expect(feedLayoutDrawsModule(layout(true), event([smd], '2000-01-01T00:00:00Z'), 'gallery')).toBe(true);
        expect(feedLayoutDrawsModule(layout(true), event([smd]), 'wishbook')).toBe(false);
    });

    it('is false for a hidden block, without Save my date or with nothing saved', () => {
        expect(feedLayoutDrawsModule(layout(false), event([smd]), 'gallery')).toBe(false);
        expect(feedLayoutDrawsModule(layout(true), event([]), 'gallery')).toBe(false);
        expect(feedLayoutDrawsModule(null, event([smd]), 'gallery')).toBe(false);
    });
});

describe('feedLayoutTypographyPresetId', () => {
    const smd = { moduleKey: 'save_my_date', isAvailable: true } as EventModuleResponseDto;
    const event = (modules: EventModuleResponseDto[]) => ({ modules }) as Pick<EventDetailResponseDto, 'modules'>;
    const layout = (themeId: string, typographyPresetId?: string) => {
        const document = { ...defaultFeedLayout(), themeId, overrides: typographyPresetId ? { typographyPresetId } : {} };
        return { document, design: SAMPLE_THEME, themeSlug: themeId, revision: 1 } as unknown as FeedLayoutDto;
    };

    it("is the pairing a Save my date design's layout names (KAN-338)", () => {
        expect(feedLayoutTypographyPresetId(layout('rose', 'classic'), event([smd]))).toBe('classic');
    });

    it('is null without one, on the wall theme, without Save my date or with nothing saved', () => {
        expect(feedLayoutTypographyPresetId(layout('rose'), event([smd]))).toBeNull();
        expect(feedLayoutTypographyPresetId(layout(WALL_THEME_ID, 'classic'), event([smd]))).toBeNull();
        expect(feedLayoutTypographyPresetId(layout('rose', 'classic'), event([]))).toBeNull();
        expect(feedLayoutTypographyPresetId(null, event([smd]))).toBeNull();
    });
});
