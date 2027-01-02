import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InvitationRenderer } from '@/components/saveMyDate/invitation/InvitationRenderer';
import { GraduatesSection } from '@/components/saveMyDate/invitation/sections/family/GraduatesSection';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationDocument } from '@/lib/invitation/document';
import { buildRenderContext, type RenderContext } from '@/lib/invitation/render';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';
import type { TextRenderer } from '@/lib/invitation/textEditing';

vi.mock('embla-carousel-react', () => ({
    default: () => [vi.fn(), { scrollPrev: vi.fn(), scrollNext: vi.fn(), on: vi.fn(), off: vi.fn(), selectedScrollSnap: () => 0 }],
}));
// next/font only works in a Next build.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

const media = (id: string) => `/files/${id}.png`;
const TITLE = 'Οι απόφοιτοί μας';
const MARIA: Graduate = { id: 'g1', name: 'Μαρία', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ', photo: { source: 'media', mediaId: 'm-g1' } };
const NIKOS: Graduate = { id: 'g2', name: 'Νίκος', degree: 'Πτυχίο Πληροφορικής', university: 'ΕΚΠΑ' };
const BLANK: Graduate = { id: 'g3', name: '', degree: '', university: '' };

type GraduatesBlock = Extract<InvitationSection, { type: 'graduates' }>;
const block = (data: Partial<GraduatesBlock['data']> = {}): GraduatesBlock => ({ ...SAMPLE_SECTIONS.graduates, data: { title: TITLE, ...data } });

// The feed's way: the cover's list on the render context.
function renderCards(graduates: readonly Graduate[], extra: Partial<RenderContext> = {}, section = block()) {
    const ctx: RenderContext = { ...buildRenderContext(SAMPLE_DOCUMENT, SAMPLE_THEME, media), graduates, ...extra };
    return render(<GraduatesSection section={section} contrast="normal" ctx={ctx} />);
}

const cards = () => document.querySelectorAll('[data-graduate-card]');
const dots = () => document.querySelector('[data-graduate-dots]');

afterEach(cleanup);

// Spec 2026-11-29-graduates-top-design.md, "The cards section" (KAN-306).
describe('GraduatesSection', () => {
    it("shows the cover's graduates on the render context, over a list left on the section", () => {
        renderCards([MARIA, NIKOS], {}, block({ graduates: [{ ...NIKOS, id: 'old', name: 'Παλιός' }] }));
        expect(cards()).toHaveLength(2);
        expect(screen.getByText('Μαρία')).toBeTruthy();
        expect(screen.queryByText('Παλιός')).toBeNull();
        // The photo's alt is the graduate's name.
        expect(screen.getByRole('img', { name: 'Μαρία' })).toBeTruthy();
    });

    it('shows a list saved on the section when nothing gives one (an invitation)', () => {
        const section = block({ graduates: [MARIA, NIKOS] });
        const invitation: InvitationDocument = { ...SAMPLE_DOCUMENT, sections: [section] };
        render(<InvitationRenderer document={invitation} theme={SAMPLE_THEME} media={media} />);
        expect(cards()).toHaveLength(2);
        expect(document.querySelector('.grad-joined-detail')?.textContent).toBe('Πτυχίο Νομικής · ΑΠΘ');
    });

    it('leaves out a graduate with nothing in it', () => {
        renderCards([BLANK, NIKOS]);
        expect(cards()).toHaveLength(1);
    });

    it("lists a graduate's fun facts in order, numbered, skipping blank ones", () => {
        renderCards([{ ...MARIA, facts: ['Παίζει κιθάρα', '', 'Έχει ταξιδέψει σε 12 χώρες'] }]);
        const items = within(screen.getByRole('list')).getAllByRole('listitem');
        expect(items.map((item) => item.textContent)).toEqual(['1Παίζει κιθάρα', '2Έχει ταξιδέψει σε 12 χώρες']);
    });

    it('draws no list for a graduate without fun facts', () => {
        renderCards([NIKOS, { ...MARIA, facts: ['', ' '] }]);
        expect(screen.queryByRole('list')).toBeNull();
    });

    it('swipes in a region named by the title, with a dot per card', () => {
        renderCards([MARIA, NIKOS]);
        expect(screen.getByRole('region', { name: TITLE })).toBeTruthy();
        expect(dots()?.getAttribute('aria-hidden')).toBe('true');
        expect(dots()?.children).toHaveLength(2);
    });

    it('draws no dots for one graduate', () => {
        renderCards([MARIA]);
        expect(cards()).toHaveLength(1);
        expect(dots()).toBeNull();
    });

    it("keeps the cards read-only in the editor: only the title edits in place, and the photos get no tools", () => {
        const renderText = vi.fn<TextRenderer>(() => null);
        const camera = vi.fn(() => null);
        renderCards([MARIA, NIKOS], { renderText, canvasTools: { photo: camera } as unknown as CanvasTools });
        expect(renderText.mock.calls.map(([props]) => props.target)).toEqual([{ sectionId: SAMPLE_SECTIONS.graduates.id, kind: 'field', path: 'title' }]);
        expect(camera).not.toHaveBeenCalled();
        expect(screen.getByText('Μαρία')).toBeTruthy();
        // No empty photo for a graduate without one.
        expect(document.querySelectorAll('.family-photo')).toHaveLength(1);
    });

    it('shows only the title without graduates', () => {
        renderCards([]);
        expect(screen.getByText(TITLE)).toBeTruthy();
        expect(cards()).toHaveLength(0);
        expect(dots()).toBeNull();
    });
});
