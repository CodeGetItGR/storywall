import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import el from '@/messages/el.json';

const state = vi.hoisted(() => ({ onScreen: true, still: false, catalogue: true }));
vi.mock('@/hooks/useSiteOnScreen', () => ({ useSiteOnScreen: () => state.onScreen }));
vi.mock('@/hooks/useSiteMotionStill', () => ({ useSiteMotionStill: () => state.still }));
vi.mock('@/lib/saveMyDateRelease', () => ({ showsSaveMyDate: () => state.catalogue }));

const theme = (eventType: string, name: string, cardThumbUrl: string | null = '/images/venue.png'): InvitationThemeCardDto => ({
    slug: name,
    name,
    eventType,
    cardColor: '#d8c7b4',
    cardThumbUrl,
});
const THEMES = [theme('WEDDING', 'Ελιά'), theme('WEDDING', 'Ρόδι'), theme('BAPTISM', 'Κύκνος', null)];

function mount(themes = THEMES) {
    return render(
        <NextIntlClientProvider locale="el" messages={el}>
            <SiteShowcase page="home" themes={themes} />
        </NextIntlClientProvider>,
    );
}

const occasions = () => within(screen.getByRole('group', { name: 'Σχέδια ανά περίσταση' }));
const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

beforeEach(() => {
    vi.useFakeTimers();
    Element.prototype.scrollTo = vi.fn() as never;
    Object.assign(state, { onScreen: true, still: false, catalogue: true });
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('SiteShowcase', () => {
    it('is left out without a design', () => {
        expect(mount([]).container).toBeEmptyDOMElement();
    });

    it('has a tab only for the event types with a design', () => {
        mount();
        expect(
            occasions()
                .getAllByRole('button')
                .map((button) => button.textContent),
        ).toEqual(['Γάμος', 'Βάπτιση']);
    });

    it('shows the picked event type and design', () => {
        mount();
        expect(screen.getByRole('img', { name: 'Ηλεκτρονικό προσκλητήριο: Ελιά' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Σχέδιο Ρόδι' }));
        expect(screen.getByRole('img', { name: 'Ηλεκτρονικό προσκλητήριο: Ρόδι' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Βάπτιση' }));
        // A design without a picture yet shows its colour, under the same name.
        expect(screen.getByRole('img', { name: 'Ηλεκτρονικό προσκλητήριο: Κύκνος' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Σχέδιο Ρόδι' })).toBeNull();
    });

    // A phone with three pixels per point must not download a picture meant for a computer.
    it('asks for the pictures at the size they are drawn', () => {
        mount();
        const sizesOf = (name: string) => screen.getByRole('img', { name }).getAttribute('sizes');
        expect(sizesOf('Ηλεκτρονικό προσκλητήριο: Ελιά')).toBe('(min-width: 601px) 295px, 246px');
        expect(sizesOf('Σχέδιο Ελιά')).toBe('(min-width: 601px) 154px, 90px');
    });

    it('changes device', () => {
        mount();
        expect(pressed('Κινητό')).toBe('true');
        fireEvent.click(screen.getByRole('button', { name: 'Laptop' }));
        expect(pressed('Laptop')).toBe('true');
        expect(pressed('Κινητό')).toBe('false');
    });

    it('moves on by itself until the visitor picks', () => {
        mount();
        act(() => void vi.advanceTimersByTime(3800));
        expect(pressed('Βάπτιση')).toBe('true');
        fireEvent.click(screen.getByRole('button', { name: 'Γάμος' }));
        act(() => void vi.advanceTimersByTime(20000));
        expect(pressed('Γάμος')).toBe('true');
    });

    it.each([
        ['off screen', { onScreen: false }],
        ['paused or with reduced motion', { still: true }],
    ])('stays put %s', (_, change) => {
        Object.assign(state, change);
        mount();
        act(() => void vi.advanceTimersByTime(20000));
        expect(pressed('Γάμος')).toBe('true');
    });

    it('links to every design only while that page is live', () => {
        const { unmount } = mount();
        expect(screen.getByRole('link', { name: /Δες όλα τα σχέδια/ })).toHaveAttribute('href', '/el/prosklitiria');
        unmount();
        state.catalogue = false;
        mount();
        expect(screen.queryByRole('link')).toBeNull();
    });
});
