import { createHash } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readFixture, STAGING_THEMES } from '@/lib/__fixtures__/stagingThemes';
import { planFeedThemeSwitch } from '@/lib/feedThemes';
import type { InvitationDocument } from '@/lib/invitation/document';
import { readFeedVersion, readThemePreview } from '@/lib/invitation/themePreview';

// What a host gets from each theme staging had before the one theme editor: these results must never change.

const hosts = readFixture('hosts.json') as Record<string, Record<string, InvitationDocument>>;

// Key order aside, so only the content counts.
function sorted(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(sorted);
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(
        Object.entries(value)
            .sort(([a], [b]) => (a < b ? -1 : 1))
            .map(([key, item]) => [key, sorted(item)]),
    );
}

const fingerprint = (document: InvitationDocument) => createHash('sha256').update(JSON.stringify(sorted(document))).digest('hex').slice(0, 16);

beforeEach(() => {
    let next = 0;
    vi.spyOn(crypto, 'randomUUID').mockImplementation(() => `00000000-0000-4000-8000-${String(next++).padStart(12, '0')}`);
});
afterEach(() => vi.restoreAllMocks());

describe.each(STAGING_THEMES)('%s', (_name, theme) => {
    it.each([
        ['new', false],
        ['filled', false],
        ['new', true],
        ['filled', true],
    ])('gives a %s feed the same look as before (finished look: %s)', (host, newEvent) => {
        const dto = { ...theme, assetUrls: Object.fromEntries(theme.imageIds.map((id) => [id, `https://cdn.test/${id}.webp`])) };
        const target = { ...readThemePreview(dto), imageIds: new Set(theme.imageIds), feedDocument: readFeedVersion(dto), newEvent };
        expect(fingerprint(planFeedThemeSwitch(hosts[theme.eventType][host], target, new Set()))).toMatchSnapshot();
    });
});
