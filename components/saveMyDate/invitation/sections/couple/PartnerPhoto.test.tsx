import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { PartnerPhoto } from '@/components/saveMyDate/invitation/sections/couple/PartnerPhoto';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';

afterEach(cleanup);

const plain = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, (mediaId) => `/${mediaId}.png`);
const guest: RenderContext = { ...plain, themeLook: { autoSlots: new Map(), slotText: {} } };
const host: RenderContext = { ...guest, hint: () => undefined };

function draw(ctx: RenderContext, hasPhoto: boolean) {
    const { data } = SAMPLE_SECTIONS.coupleProfiles;
    const frame = { frameId: 'fr-oval', boxScale: 1, animation: 'none' };
    const partnerA = { ...data.partnerA, frame, photo: hasPhoto ? data.partnerA.photo : undefined };
    const section = { ...SAMPLE_SECTIONS.coupleProfiles, data: { ...data, partnerA } } as Parameters<typeof PartnerPhoto>[0]['section'];
    return render(<PartnerPhoto section={section} path="partnerA" ctx={ctx} />).container;
}

describe('PartnerPhoto', () => {
    it("draws the photo in the theme's frame, named after the partner", () => {
        draw(guest, true);
        expect(screen.getByRole('img', { name: 'Γιάννης' }).tagName.toLowerCase()).toBe('svg');
        expect(screen.getByRole('img', { name: 'Οβάλ' })).toBeTruthy();
    });

    it('shows the host an empty frame, and a guest nothing', () => {
        expect(draw(host, false).querySelector('.photo-frame-art')).not.toBeNull();
        cleanup();
        expect(draw(guest, false).innerHTML).toBe('');
    });

    it('has no frame on an older event', () => {
        expect(draw(plain, true).querySelector('.photo-frame-art')).toBeNull();
    });
});
