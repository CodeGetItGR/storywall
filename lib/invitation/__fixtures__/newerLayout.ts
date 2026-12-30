import type { FeedLayoutDto } from '@/lib/api/types';
import { defaultFeedLayout } from '@/lib/feedLayout';

// A feed layout a newer version of the app saved: its document has a field this version doesn't know.
export function newerFeedLayout(revision = 4): FeedLayoutDto {
    const document = defaultFeedLayout();
    return {
        themeSlug: null,
        revision,
        document: { ...document, overrides: { ...document.overrides, fromANewerVersion: true } },
        design: null,
        imageUrls: {},
        updatedAt: '2026-12-29T10:00:00Z',
    };
}

// A feed layout this version reads, on a theme whose design a newer version saved.
export function newerThemeLayout(revision = 4): FeedLayoutDto {
    return {
        ...newerFeedLayout(revision),
        themeSlug: 'rose',
        document: { ...defaultFeedLayout(), themeId: 'rose-garden' },
        design: { fromANewerVersion: true },
    };
}
