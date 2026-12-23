import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedLook } from '@/components/feed/layout/FeedLook';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';

vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: 'fonts' }));

const plain = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), () => undefined);

function rootClasses(themeLook?: RenderContext['themeLook']) {
    const { container } = render(
        <FeedLook ctx={{ ...plain, themeLook }} lang="el" fontFaces="">
            {null}
        </FeedLook>,
    );
    return container.querySelector('.smd-invitation')!.classList;
}

afterEach(cleanup);

describe('FeedLook', () => {
    // feedLayout.css turns the browser's faked bold off for its titles: Alegreya's drew hollow digits (KAN-346).
    it('marks the default look, and no theme', () => {
        const look = { slots: new Map() } as unknown as NonNullable<RenderContext['themeLook']>;
        expect(rootClasses({ ...look, isDefault: true }).contains('feed-default-look')).toBe(true);
        expect(rootClasses(look).contains('feed-default-look')).toBe(false);
        expect(rootClasses().contains('feed-default-look')).toBe(false);
    });
});
