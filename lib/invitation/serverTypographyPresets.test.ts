// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const serverGet = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/serverFetch', () => ({ serverPublicCachedGet: serverGet }));

import type { PublishedInvitation } from '@/lib/invitation/publishedInvitation';
import { SAMPLE_DOCUMENT, SAMPLE_THEME } from '@/lib/invitation/samples';
import { withHostTypography } from '@/lib/invitation/serverTypographyPresets';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';

const CLASSIC: TypographyPresetOption = { id: 'classic', name: 'Classic', titleFont: 'Cinzel', bodyFont: 'Lora', buttonFont: null };

function invitation(presetId?: string): PublishedInvitation {
    return {
        document: { ...SAMPLE_DOCUMENT, overrides: presetId ? { typographyPresetId: presetId } : {} },
        theme: SAMPLE_THEME,
        media: () => undefined,
        eventType: 'WEDDING',
    };
}

beforeEach(() => serverGet.mockReset());

describe('withHostTypography', () => {
    it("draws the published invitation in its host's pairing", async () => {
        serverGet.mockResolvedValue([CLASSIC]);
        const shown = await withHostTypography(invitation('classic'));
        expect(serverGet.mock.calls[0][0]).toBe('/api/invitation-typography-presets?eventType=WEDDING');
        expect(shown.theme.fonts).toEqual({ title: 'Cinzel', body: 'Lora' });
    });

    it("keeps the theme's fonts for a pairing no longer offered, or when the list fails", async () => {
        serverGet.mockResolvedValueOnce([]);
        expect((await withHostTypography(invitation('classic'))).theme).toBe(SAMPLE_THEME);
        serverGet.mockRejectedValueOnce(new Error('down'));
        expect((await withHostTypography(invitation('classic'))).theme).toBe(SAMPLE_THEME);
    });

    it('asks for nothing when the host picked no pairing', async () => {
        await withHostTypography(invitation());
        await withHostTypography({ ...invitation('classic'), eventType: undefined });
        expect(serverGet).not.toHaveBeenCalled();
    });
});
