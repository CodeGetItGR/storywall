import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { storyEvent } from '@/.storybook/fixtures';
import { GraduatesDateRow } from '@/components/feed/graduates/GraduatesDateRow';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { buildRenderContext } from '@/lib/invitation/render';
import type { Graduate } from '@/lib/invitation/sections';
import en from '@/messages/en.json';

const gift = vi.hoisted(() => ({ giftHref: null as string | null, giftName: 'Gifts' }));
vi.mock('@/hooks/useFeedGift', () => ({ useFeedGift: () => gift }));

afterEach(cleanup);
beforeEach(() => {
    gift.giftHref = null;
});

const media = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), (mediaId) => `https://media.example/${mediaId}.webp`);
const event = storyEvent({ eventType: 'GRADUATION' });

const GRADUATES: Graduate[] = [
    { id: 'g1', name: 'Μαρία Παπαδοπούλου', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ', photo: { source: 'media', mediaId: 'm-1' } },
    { id: 'g2', name: 'Νίκος', degree: 'Πτυχίο Πληροφορικής', university: 'ΕΚΠΑ' },
    { id: 'g3', name: 'Ελένη', degree: '', university: '' },
];

function renderRow({ count = 3, editing = false }: { count?: number; editing?: boolean } = {}) {
    return render(
        <NextIntlClientProvider locale="en" messages={en}>
            <GraduatesDateRow event={event} placeHref="/events/evt/location/main" wishlist graduates={GRADUATES.slice(0, count)} media={media} editing={editing} />
        </NextIntlClientProvider>,
    );
}

const graduatesButton = () => screen.queryByRole('button', { name: en.FeedPage.graduates });
const giftLink = () => screen.queryByRole('link', { name: 'Gifts' });
// The middle of the date and place row, and the line under it.
const middle = () => document.querySelector<HTMLElement>('[data-row-middle]');
const below = () => document.querySelector<HTMLElement>('[data-row-below]');

describe('GraduatesDateRow', () => {
    it('keeps the date and the place, the place opening the ceremony', () => {
        renderRow();
        expect(screen.getByRole('link', { name: new RegExp(event.location!.name!) })).toHaveAttribute('href', '/events/evt/location/main');
    });

    it('puts the Graduates button alone in the middle of the row', () => {
        renderRow();
        expect(within(middle()!).getByRole('button', { name: en.FeedPage.graduates })).toBeTruthy();
        expect(giftLink()).toBeNull();
        expect(below()).toBeNull();
    });

    it('puts the Graduates and gift buttons on a line under the row', () => {
        gift.giftHref = '/gifts';
        renderRow();
        expect(middle()).toBeNull();
        const line = below()!;
        expect(within(line).getByRole('button', { name: en.FeedPage.graduates })).toBeTruthy();
        expect(within(line).getByRole('link', { name: 'Gifts' })).toHaveAttribute('href', '/gifts');
    });

    it('puts the gift button in the middle when there is one graduate', () => {
        gift.giftHref = '/gifts';
        renderRow({ count: 1 });
        expect(graduatesButton()).toBeNull();
        expect(within(middle()!).getByRole('link', { name: 'Gifts' })).toBeTruthy();
        expect(below()).toBeNull();
    });

    it('draws no buttons while editing', () => {
        gift.giftHref = '/gifts';
        renderRow({ editing: true });
        expect(graduatesButton()).toBeNull();
        expect(giftLink()).toBeNull();
    });

    it("opens the sheet with each graduate's degree and university", () => {
        renderRow();
        fireEvent.click(graduatesButton()!);
        const sheet = screen.getByRole('dialog', { name: en.FeedPage.graduates });
        expect(within(sheet).getByText('Πτυχίο Νομικής · ΑΠΘ')).toBeTruthy();
        expect(within(sheet).getByText('Πτυχίο Πληροφορικής · ΕΚΠΑ')).toBeTruthy();
        expect(within(sheet).getByRole('img', { name: 'Μαρία Παπαδοπούλου' })).toHaveAttribute('src', 'https://media.example/m-1.webp');
        expect(within(sheet).getByText('Ελένη')).toBeTruthy();
    });
});
