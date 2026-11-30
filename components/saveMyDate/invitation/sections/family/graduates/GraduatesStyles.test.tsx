import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { InvitationRenderer } from '@/components/saveMyDate/invitation/InvitationRenderer';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_DOCUMENT, SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { type Graduate, GRADUATES_STYLES, type GraduatesStyle, type InvitationSection } from '@/lib/invitation/sections';

vi.mock('embla-carousel-react', () => ({
    default: () => [vi.fn(), { scrollPrev: vi.fn(), scrollNext: vi.fn(), on: vi.fn(), off: vi.fn(), selectedScrollSnap: () => 0 }],
}));
// next/font only works in a Next build.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

const media = (id: string) => `/files/${id}.png`;
const WITH_PHOTO = { id: 'g1', name: 'Μαρία', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ', photo: { source: 'media' as const, mediaId: 'm-g1' } };
const NO_PHOTO = { id: 'g2', name: 'Νίκος', degree: 'Πτυχίο Πληροφορικής', university: 'ΕΚΠΑ' };

function renderStyle(style: GraduatesStyle, graduates: Graduate[] = [WITH_PHOTO, NO_PHOTO], host = false) {
    const section = { ...SAMPLE_SECTIONS.graduates, data: { title: 'Οι απόφοιτοί μας', style, graduates } } as InvitationSection;
    const document: InvitationDocument = { ...SAMPLE_DOCUMENT, sections: [section] };
    const canvasTools = host ? ({ photo: () => null } as unknown as CanvasTools) : undefined;
    return render(<InvitationRenderer document={document} theme={SAMPLE_THEME} media={media} canvasTools={canvasTools} />);
}

afterEach(cleanup);

describe('Graduates styles', () => {
    it.each(GRADUATES_STYLES)('%s: one card per graduate, with its fun facts', (style) => {
        renderStyle(style, [{ ...WITH_PHOTO, facts: ['Παίζει κιθάρα'] }, NO_PHOTO, { ...WITH_PHOTO, id: 'g3', name: 'Ελένη' }]);
        expect(document.querySelectorAll('[data-graduate-card]')).toHaveLength(3);
        expect(screen.getByRole('listitem').textContent).toBe('1Παίζει κιθάρα');
    });

    it('stickers: decorates the title and each photo, by position', () => {
        renderStyle('stickers', [WITH_PHOTO, { ...WITH_PHOTO, id: 'g3', name: 'Ελένη' }]);
        // Title: a star and confetti. First graduate: diploma and star. Second: books and champagne.
        expect(screen.getAllByRole('img', { name: 'Αστέρι' })).toHaveLength(2);
        expect(screen.getAllByRole('img', { name: 'Κομφετί' })).toHaveLength(1);
        expect(screen.getByRole('img', { name: 'Δίπλωμα' })).toBeTruthy();
        expect(screen.getByRole('img', { name: 'Βιβλία' })).toBeTruthy();
        expect(screen.getByRole('img', { name: 'Σαμπάνια' })).toBeTruthy();
    });

    it('stickers: a graduate without a photo gets none', () => {
        renderStyle('stickers', [NO_PHOTO]);
        expect(screen.queryByRole('img', { name: 'Δίπλωμα' })).toBeNull();
    });

    it('cap: puts a cap on each photo, none on a graduate without one', () => {
        renderStyle('cap');
        expect(screen.getAllByRole('img', { name: 'Καπέλο αποφοίτησης' })).toHaveLength(1);
        expect(screen.getByText('ΕΚΠΑ')).toBeTruthy();
    });

    // The cards are read-only: a host adds the photos on the top.
    it('cap: no empty photo or cap for a host either', () => {
        renderStyle('cap', [NO_PHOTO], true);
        expect(screen.queryByRole('img', { name: 'Καπέλο αποφοίτησης' })).toBeNull();
    });

    it('polaroids: the name in the polaroid, degree and university on one line under it', () => {
        renderStyle('polaroids');
        const polaroid = document.querySelector('.grad-polaroid');
        expect(polaroid?.textContent).toContain('Μαρία');
        expect(screen.getByRole('img', { name: 'Ταινία' })).toBeTruthy();
        expect(document.querySelectorAll('.grad-joined-detail')[0]?.textContent).toBe('Πτυχίο Νομικής · ΑΠΘ');
    });

    it('polaroids: no polaroid for a guest when there is no photo', () => {
        renderStyle('polaroids', [NO_PHOTO]);
        expect(document.querySelector('.grad-polaroid')).toBeNull();
        expect(screen.getByText('Νίκος')).toBeTruthy();
    });

    it('polaroids: no empty polaroid for a host either', () => {
        renderStyle('polaroids', [NO_PHOTO], true);
        expect(document.querySelector('.grad-polaroid')).toBeNull();
    });

    it('cover: university at the top, name and degree at the bottom, over the photo', () => {
        renderStyle('cover');
        const cover = document.querySelector('.grad-cover');
        expect(cover?.querySelector('.grad-cover-top')?.textContent).toBe('ΑΠΘ');
        expect(cover?.querySelector('.grad-cover-bottom')?.textContent).toContain('Μαρία');
        expect(cover?.querySelector('.grad-cover-bottom')?.textContent).toContain('Πτυχίο Νομικής');
    });

    it('cover: shrinks a long name', () => {
        renderStyle('cover', [{ ...WITH_PHOTO, name: 'Αλεξάνδρα-Παναγιώτα Παπαδημητροπούλου' }]);
        const cover = document.querySelector<HTMLElement>('.grad-cover');
        expect(cover?.style.getPropertyValue('--grad-name-scale')).toBe('0.6');
    });

    it('cover: no cover for a guest when there is no photo', () => {
        renderStyle('cover', [NO_PHOTO]);
        expect(document.querySelector('.grad-cover')).toBeNull();
        expect(screen.getByText('ΕΚΠΑ')).toBeTruthy();
    });

    it('cover: no empty cover for a host either', () => {
        renderStyle('cover', [NO_PHOTO], true);
        expect(document.querySelector('.grad-cover')).toBeNull();
    });

    it('cover: the fun facts over the photo, under the name and degree', () => {
        renderStyle('cover', [{ ...WITH_PHOTO, facts: ['Παίζει κιθάρα', 'Έχει ταξιδέψει σε 12 χώρες'] }]);
        const bottom = document.querySelector('.grad-cover .grad-cover-bottom');
        expect(bottom?.querySelectorAll('li')).toHaveLength(2);
    });
});
