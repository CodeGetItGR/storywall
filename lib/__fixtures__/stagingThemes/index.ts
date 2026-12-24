import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import type { InvitationThemePublicDto } from '@/lib/invitation/themePreview';

// The nine themes staging had on 2026-12-22, as saved, without their image addresses. They prove a change leaves
// existing themes alone; never edit them.

type StoredTheme = Pick<InvitationThemePublicDto, 'slug' | 'name' | 'eventType' | 'pageTone'> & {
    design: Record<string, unknown>;
    document: Record<string, unknown>;
    feedDocument: Record<string, unknown> | null;
    imageIds: string[];
};

const FOLDER = join(process.cwd(), 'lib/__fixtures__/stagingThemes');

export function readFixture(file: string): unknown {
    return JSON.parse(readFileSync(join(FOLDER, file), 'utf8'));
}

export const STAGING_THEMES: readonly (readonly [string, StoredTheme])[] = readdirSync(FOLDER)
    .filter((file) => /^(wedding|baptism)-/.test(file))
    .sort()
    .map((file) => [file.replace('.json', ''), readFixture(file) as StoredTheme] as const);

// The theme as the admin API answers for it.
export function adminTheme(theme: StoredTheme, overrides: Partial<AdminInvitationThemeDto> = {}): AdminInvitationThemeDto {
    return {
        id: theme.slug,
        eventType: theme.eventType,
        status: 'ACTIVE',
        name: theme.name,
        slug: theme.slug,
        code: null,
        description: null,
        cardColor: null,
        seoTitle: null,
        seoDescription: null,
        ogImageAssetId: null,
        cardThumbAssetId: null,
        productPhotos: [],
        sortOrder: 1,
        design: theme.design,
        document: theme.document,
        feedDocument: theme.feedDocument,
        revision: 1,
        assets: theme.imageIds.map((assetId) => ({
            assetId,
            url: `https://cdn.test/${assetId}.webp`,
            contentType: 'image/webp',
            width: 10,
            height: 10,
            byteSize: 100,
        })),
        updatedAt: '2026-12-22T10:00:00Z',
        ...overrides,
    };
}
