import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { ERROR_CODES } from '@/lib/api/errors';
import type { FeedLayoutDto } from '@/lib/api/types';
import { saveDraftFeedTheme } from '@/lib/draftFeedTheme';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { newerFeedLayout } from '@/lib/invitation/__fixtures__/newerLayout';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';

const event = { id: 'e1', eventType: 'WEDDING' as const, createdAt: '2026-12-19T10:00:00Z' };
const moduleKeys = ['save_my_date'];
const notSelectable = () => new ApiError(409, { errorCode: ERROR_CODES.THEME_PRESET_NOT_SELECTABLE, title: 'x', status: 409 });

function layout(overrides: Partial<FeedLayoutDto> = {}): FeedLayoutDto {
    return { themeSlug: null, revision: 2, document: defaultFeedLayout(), design: null, imageUrls: {}, updatedAt: '2026-12-19T10:00:00Z', ...overrides };
}

function io(overrides: Partial<Parameters<typeof saveDraftFeedTheme>[0]['io']> = {}) {
    return {
        fetchLayout: vi.fn().mockResolvedValue(null),
        loadTheme: vi.fn().mockResolvedValue(THEME_PUBLIC_DTO),
        save: vi.fn().mockResolvedValue({ revision: 1 }),
        sectionCopy: (type: string) => type,
        ...overrides,
    };
}

describe('saveDraftFeedTheme', () => {
    it('saves the starter layout on the theme when the draft has none', async () => {
        const deps = io();
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toEqual({ status: 'saved' });
        const request = vi.mocked(deps.save).mock.calls[0][0];
        expect(request).toMatchObject({ revision: 0, themeSlug: THEME_PUBLIC_DTO.slug });
        expect(request.document.sections.map((section: { type: string }) => section.type)).toContain('locations');
    });

    it("keeps the feed's photo prompt, as a new feed starts with it", async () => {
        const deps = io({ promptText: 'Share your photos' });
        await saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps });
        const request = vi.mocked(deps.save).mock.calls[0][0];
        expect(request.document.sections.map((section: { type: string }) => section.type)).toContain('feedPrompt');
    });

    it('does nothing when the draft is already on the theme', async () => {
        const deps = io({ fetchLayout: vi.fn().mockResolvedValue(layout({ revision: 3, themeSlug: THEME_PUBLIC_DTO.slug })) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toEqual({ status: 'saved' });
        expect(deps.save).not.toHaveBeenCalled();
    });

    it('saves on the draft’s revision when it already has a layout', async () => {
        const deps = io({ fetchLayout: vi.fn().mockResolvedValue(layout()) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toEqual({ status: 'saved' });
        expect(vi.mocked(deps.save).mock.calls[0][0]).toMatchObject({ revision: 2, themeSlug: THEME_PUBLIC_DTO.slug });
    });

    it("never saves over a layout it can't read", async () => {
        const deps = io({ fetchLayout: vi.fn().mockResolvedValue(newerFeedLayout()) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toMatchObject({ status: 'failed' });
        expect(deps.save).not.toHaveBeenCalled();
    });

    it('says withdrawn when the theme is gone or refused', async () => {
        const goneError = new ApiError(404, null);
        const gone = io({ loadTheme: vi.fn().mockRejectedValue(goneError) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: 'gone', io: gone })).resolves.toEqual({ status: 'withdrawn', error: goneError });
        const refusedError = notSelectable();
        const refused = io({ save: vi.fn().mockRejectedValue(refusedError) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: refused })).resolves.toEqual({ status: 'withdrawn', error: refusedError });
    });

    it('says failed on anything else', async () => {
        const error = new ApiError(503, null);
        const deps = io({ save: vi.fn().mockRejectedValue(error) });
        await expect(saveDraftFeedTheme({ event, moduleKeys, slug: THEME_PUBLIC_DTO.slug, io: deps })).resolves.toEqual({ status: 'failed', error });
    });
});
