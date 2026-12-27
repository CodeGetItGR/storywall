import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { CoupleProfileText } from '@/components/saveMyDate/invitation/sections/couple/CoupleProfileText';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';

afterEach(cleanup);

const guest = buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, () => undefined);
const host: RenderContext = { ...guest, hint: () => undefined };

function draw(ctx: RenderContext, familyNames: string) {
    const section = SAMPLE_SECTIONS.coupleProfiles as Parameters<typeof CoupleProfileText>[0]['section'];
    const partner = { name: 'Eleni', role: 'The bride', familyLabel: 'Family', familyNames };
    render(<CoupleProfileText section={section} path="partnerA" partner={partner} contrast="normal" ctx={ctx} />);
}

describe('CoupleProfileText', () => {
    // Owner, 2026-12-27.
    it('says bride or groom above the name', () => {
        draw(guest, 'George & Anna');
        const lines = ['The bride', 'Eleni', 'Family', 'George & Anna'].map((line) => screen.getByText(line));
        const all = Array.from(document.body.querySelectorAll('h2, p'));
        expect(lines.map((line) => all.indexOf(line))).toEqual([0, 1, 2, 3]);
        expect(screen.getByRole('heading', { level: 2, name: 'Eleni' })).toBeTruthy();
    });

    it("heads the parents' names, for guests only once there are some", () => {
        draw(guest, 'George & Anna');
        expect(screen.getByText('Family')).toBeTruthy();
        cleanup();
        draw(guest, '');
        expect(screen.getByText('The bride')).toBeTruthy();
        expect(screen.queryByText('Family')).toBeNull();
        cleanup();
        draw(host, '');
        expect(screen.getByText('Family')).toBeTruthy();
    });
});
