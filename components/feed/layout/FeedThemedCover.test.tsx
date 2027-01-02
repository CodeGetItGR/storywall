import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { BannerTitle } from '@/components/feed/BannerTitle';
import { FeedThemedCover } from '@/components/feed/layout/FeedThemedCover';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

afterEach(cleanup);

const plain = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, () => undefined);
const cover = { ...SAMPLE_SECTIONS.feedCover, data: { titleStyle: { size: 60, color: '#d6c36f' } }, elements: [] } as InvitationSection;

function titleIn(ctx: RenderContext) {
    render(
        <FeedThemedCover section={cover} ctx={ctx}>
            <BannerTitle title="Μαρία & Γιώργος" />
        </FeedThemedCover>,
    );
    return screen.getByRole('heading', { level: 1, name: 'Μαρία & Γιώργος' });
}

describe('FeedThemedCover', () => {
    it("writes the title as the theme does, a couple's names on a line each", () => {
        const title = titleIn({ ...plain, themeLook: { autoSlots: new Map(), slotText: {} } });
        expect(title.style.color).toBe('rgb(214, 195, 111)');
        expect(title.querySelectorAll('.block')).toHaveLength(3);
    });

    it("leaves an older event's title alone", () => {
        const title = titleIn(plain);
        expect(title.style.color).toBe('');
        expect(title.querySelector('.block')).toBeNull();
    });
});
