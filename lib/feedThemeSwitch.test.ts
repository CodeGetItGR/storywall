import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { type FeedLayoutState, saveFeedLayoutSwitch } from '@/lib/feedThemeSwitch';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import { DRAFT_REVISION_STALE_ERROR_CODE } from '@/lib/invitation/drafts';

const plain: FeedLayoutState = { document: defaultFeedLayout(), revision: 0, themeSlug: null };
const stale = () => new ApiError(409, { errorCode: DRAFT_REVISION_STALE_ERROR_CODE, title: 'stale', status: 409 });

function deps(save = vi.fn().mockResolvedValue({ revision: 1 })) {
    return {
        loadTheme: vi.fn().mockResolvedValue(THEME_PUBLIC_DTO),
        save,
        freshLayout: vi.fn().mockResolvedValue({ ...plain, revision: 4 }),
        wall: wallThemeDesign(null),
        eventType: 'WEDDING',
        newEvent: true,
    };
}

describe('saveFeedLayoutSwitch', () => {
    it('saves the layout on the theme with its slug and the current revision', async () => {
        const d = deps();
        await saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d);
        expect(d.save).toHaveBeenCalledWith(expect.objectContaining({ revision: 0, themeSlug: THEME_PUBLIC_DTO.slug }));
        expect(d.save.mock.calls[0][0].document.themeId).not.toBe('wall');
    });

    it('reads the layout again and retries once on a stale revision', async () => {
        const d = deps(vi.fn().mockRejectedValueOnce(stale()).mockResolvedValueOnce({ revision: 5 }));
        await saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d);
        expect(d.freshLayout).toHaveBeenCalledTimes(1);
        expect(d.save).toHaveBeenLastCalledWith(expect.objectContaining({ revision: 4 }));
    });

    it('throws when the retry is stale too', async () => {
        const d = deps(vi.fn().mockRejectedValue(stale()));
        await expect(saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d)).rejects.toBeInstanceOf(ApiError);
        expect(d.save).toHaveBeenCalledTimes(2);
    });

    it('throws any other refusal at once', async () => {
        const d = deps(vi.fn().mockRejectedValue(new ApiError(500, null)));
        await expect(saveFeedLayoutSwitch(plain, THEME_PUBLIC_DTO.slug, d)).rejects.toBeInstanceOf(ApiError);
        expect(d.freshLayout).not.toHaveBeenCalled();
    });

    it('moves back to the wall theme with a null slug', async () => {
        const d = deps();
        await saveFeedLayoutSwitch({ ...plain, themeSlug: THEME_PUBLIC_DTO.slug }, null, d);
        expect(d.save).toHaveBeenCalledWith(expect.objectContaining({ themeSlug: null }));
    });
});
