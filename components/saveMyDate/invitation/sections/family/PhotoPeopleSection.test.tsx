import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InvitationSection } from '@/components/saveMyDate/invitation/InvitationSection';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection as Section } from '@/lib/invitation/sections';
import en from '@/messages/en.json';

// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));

afterEach(cleanup);

const plain = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, (mediaId) => `/${mediaId}.png`);
const themed: RenderContext = { ...plain, themeLook: { autoSlots: new Map(), slotText: {} } };
const decoration = { image: { source: 'theme' as const, assetId: 'el-leaf' }, width: 260 };
const photo = { source: 'media' as const, mediaId: 'm-1' };

function draw(ctx: RenderContext, withPhoto = false) {
    const { data } = SAMPLE_SECTIONS.godparents;
    const godparents = [{ name: 'Anna', ...(withPhoto && { photo }) }, { name: 'George' }];
    const section = { ...SAMPLE_SECTIONS.godparents, data: { ...data, godparents, decoration } } as unknown as Section;
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <InvitationSection section={section} index={0} ctx={ctx} />
        </NextIntlClientProvider>,
    ).container;
}

describe("the godparents on a new event's invitation", () => {
    it("have the theme's drawing over them, and names one under the other", () => {
        const container = draw(themed);
        expect(screen.getByText('Anna')).toBeTruthy();
        expect(container.querySelector('.family-names-only')).not.toBeNull();
        expect(container.querySelector('.family-godparents > .family-element-slot')).not.toBeNull();
    });

    it('stay side by side with a photo', () => {
        expect(draw(themed, true).querySelector('.family-names-only')).toBeNull();
    });

    it('stay as they were on an older event', () => {
        const container = draw(plain);
        expect(container.querySelector('.family-names-only')).toBeNull();
        expect(container.querySelector('.family-godparents > .family-element-slot')).toBeNull();
    });
});
