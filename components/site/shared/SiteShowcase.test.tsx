import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import type { TryDesigns } from '@/lib/site/tryDesign';
import el from '@/messages/el.json';

const state = vi.hoisted(() => ({ onScreen: true, still: false, catalogue: true }));
vi.mock('@/hooks/useSiteOnScreen', () => ({ useSiteOnScreen: () => state.onScreen }));
vi.mock('@/hooks/useSiteMotionStill', () => ({ useSiteMotionStill: () => state.still }));
vi.mock('@/lib/saveMyDateRelease', async (original) => ({ ...(await original<object>()), showsSaveMyDate: () => state.catalogue }));

const theme = (eventType: string, name: string, cardThumbUrl: string | null = '/images/venue.png'): InvitationThemeCardDto => ({
    slug: name,
    name,
    eventType,
    cardColor: '#d8c7b4',
    cardThumbUrl,
});
const THEMES = [theme('WEDDING', 'Ελιά'), theme('WEDDING', 'Ρόδι'), theme('BAPTISM', 'Κύκνος', null)];

const TRY: TryDesigns = {
    WEDDING: { amountMinor: 7500, currency: 'EUR', label: '75€', from: true },
    BAPTISM: { amountMinor: 6900, currency: 'EUR', label: '69€', from: false },
};

function mount(themes = THEMES, tryDesigns: TryDesigns = {}) {
    return render(
        <NextIntlClientProvider locale="el" messages={el}>
            <SiteShowcase page="home" themes={themes} tryDesigns={tryDesigns} />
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

    describe('trying a design', () => {
        const tryLink = () => screen.getByRole('link', { name: 'Δοκίμασε δωρεάν τώρα' });
        const stage = () => screen.getByRole('group', { name: 'Σχέδια ανά περίσταση' }).parentElement!;

        it("opens the design on screen, in the page's language, and says which one and for how much", () => {
            mount(THEMES, TRY);
            expect(tryLink()).toHaveAttribute('href', `/try?design=${encodeURIComponent('Ελιά')}&lang=el`);
            expect(tryLink()).toHaveAttribute('rel', 'nofollow');
            expect(tryLink()).toHaveAccessibleDescription('Σχέδιο Ελιά από 75€');
            fireEvent.click(screen.getByRole('button', { name: 'Σχέδιο Ρόδι' }));
            expect(tryLink().getAttribute('href')).toContain(encodeURIComponent('Ρόδι'));
            fireEvent.click(screen.getByRole('button', { name: 'Βάπτιση' }));
            expect(tryLink()).toHaveAccessibleDescription('Σχέδιο Κύκνος 69€');
        });

        it('counts as a create click, and never says which design', () => {
            mount(THEMES, TRY);
            expect(JSON.parse(tryLink().getAttribute('data-landing-click')!)).toEqual({ event: 'create', placement: 'themes' });
        });

        it('has no price line without a price', () => {
            mount(THEMES, { WEDDING: null });
            expect(tryLink()).toHaveAccessibleDescription('Σχέδιο Ελιά');
            expect(stage().textContent).not.toContain('€');
        });

        it('has no button on an event type that cannot be tried, and keeps its place', () => {
            mount([...THEMES, theme('PRIVATE_PARTY', 'Νύχτα')], { WEDDING: TRY.WEDDING });
            const place = tryLink().parentElement!;
            fireEvent.click(screen.getByRole('button', { name: 'Πάρτι' }));
            expect(screen.queryByRole('link', { name: 'Δοκίμασε δωρεάν τώρα' })).toBeNull();
            expect(place).toBeInTheDocument();
            expect(place).toBeEmptyDOMElement();
        });

        it.each([
            ['a touch', () => fireEvent.pointerDown(screen.getByRole('img', { name: 'Ηλεκτρονικό προσκλητήριο: Ελιά' }))],
            ['the mouse', () => fireEvent.mouseEnter(stage())],
            ['the keyboard', () => act(() => tryLink().focus())],
        ])('stops at %s, so the link opens the design they saw', (_, reach) => {
            mount([THEMES[0], THEMES[2]], TRY);
            reach();
            act(() => void vi.advanceTimersByTime(20000));
            expect(tryLink().getAttribute('href')).toContain(encodeURIComponent('Ελιά'));
        });

        it('leaves the coral look to the button that tries one', () => {
            const all = () => screen.getByRole('link', { name: /Δες όλα τα σχέδια/ }).className;
            const { unmount } = mount(THEMES, TRY);
            expect(all()).not.toContain('linear-gradient');
            unmount();
            mount();
            expect(all()).toContain('linear-gradient');
        });
    });
});
