import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storyEvent, storyPhotos } from '@/.storybook/fixtures';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { defaultFeedLayout, wallThemeDesign } from '@/lib/feedLayout';
import { buildRenderContext } from '@/lib/invitation/render';
import type { Graduate } from '@/lib/invitation/sections';
import en from '@/messages/en.json';

vi.mock('@/hooks/useFeedCoverBlock', () => ({
    useFeedCoverBlock: () => ({ pageLoaded: false, onIllustrationError: vi.fn(), giftHref: '/gifts', giftName: 'Gifts' }),
}));
vi.mock('@/components/common/ProtectedImage', () => ({ ProtectedImage: () => null }));

function renderCover(props: Partial<ComponentProps<typeof FeedCoverBlock>> = {}) {
    render(
        <QueryClientProvider client={new QueryClient()}>
            <NextIntlClientProvider locale="en" messages={en}>
                <FeedCoverBlock event={storyEvent()} isHost wishlist={false} {...props} />
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

const TOP_ART = { src: '/art.webp', scale: 1.2, animation: 'none' as const };
const artAlt = en.InvitationRenderer.mainArtAlt;
const WALL_ART = { presetKey: 'x', backgroundColor: '#FFFFFF', illustrationUrl: '/a.webp', titleColor: null, headingFont: null };

const addPhoto = () => screen.queryByRole('link', { name: en.FeedPage.addCoverPhoto });
const session = (key: 'mainSession' | 'secondarySession') => screen.queryByRole('link', { name: en.FeedPage[key] });

afterEach(cleanup);

describe('FeedCoverBlock Add cover photo', () => {
    it('sits in the corner', () => {
        renderCover();
        expect(addPhoto()).toHaveClass('absolute', 'top-4', 'left-4');
    });

    it.each([
        ['with a cover photo', { event: storyEvent({ coverMedia: storyPhotos[0] }) }],
        [
            'on a theme with art',
            {
                event: storyEvent({
                    theme: { presetKey: 'x', backgroundColor: '#FFFFFF', illustrationUrl: '/a.webp', titleColor: null, headingFont: null },
                }),
            },
        ],
        ['to a guest', { isHost: false }],
    ])('is not offered %s', (_, props) => {
        renderCover(props);
        expect(addPhoto()).toBeNull();
    });
});

describe("FeedCoverBlock with a theme's top illustration", () => {
    it('draws it with the title and the buttons, and offers no cover photo', () => {
        renderCover({ topArt: TOP_ART });
        expect(screen.getByRole('img', { name: artAlt })).toHaveAttribute('src', '/art.webp');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(storyEvent().title);
        expect(session('mainSession')).toBeTruthy();
        expect(addPhoto()).toBeNull();
    });

    it('wins over the wall theme\'s illustration', () => {
        renderCover({ topArt: TOP_ART, event: storyEvent({ theme: WALL_ART }) });
        expect(screen.getByRole('img', { name: artAlt })).toBeTruthy();
    });

    it('gives way to a cover photo', () => {
        renderCover({ topArt: TOP_ART, event: storyEvent({ coverMedia: storyPhotos[0] }) });
        expect(screen.queryByRole('img', { name: artAlt })).toBeNull();
    });

    it('draws no buttons while editing', () => {
        renderCover({ topArt: TOP_ART, editing: true });
        expect(screen.getByRole('img', { name: artAlt })).toBeTruthy();
        expect(screen.queryAllByRole('link')).toEqual([]);
    });
});

describe('FeedCoverBlock while editing', () => {
    it('draws no buttons: no photo, session or gift', () => {
        renderCover({ editing: true });
        expect(screen.queryAllByRole('link')).toEqual([]);
        expect(screen.queryAllByRole('button')).toEqual([]);
    });

    it('draws them all outside edit mode', () => {
        renderCover();
        expect(addPhoto()).toBeTruthy();
        expect(session('mainSession')).toBeTruthy();
        expect(session('secondarySession')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Gifts' })).toBeTruthy();
    });
});

describe('FeedCoverBlock with the Places section on the page (KAN-293)', () => {
    it('leaves out the place buttons, and keeps the rest', () => {
        renderCover({ places: false });
        expect(session('mainSession')).toBeNull();
        expect(session('secondarySession')).toBeNull();
        expect(addPhoto()).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Gifts' })).toBeTruthy();
    });
});

describe('FeedCoverBlock on a Graduation event (KAN-306)', () => {
    const graduation = storyEvent({ eventType: 'GRADUATION' });
    const graduatesCtx = buildRenderContext(defaultFeedLayout(), wallThemeDesign(null), (mediaId) => `https://media.example/${mediaId}.webp`);
    const graduates: Graduate[] = [
        { id: 'g1', name: 'Μαρία Παπαδοπούλου', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ', photo: { source: 'media', mediaId: 'm-1' } },
        { id: 'g2', name: 'Νίκος', degree: 'Πτυχίο Νομικής', university: 'ΑΠΘ' },
    ];
    const banner = () => document.querySelector('.graduates-top') === null;
    const addGraduate = () => screen.queryByRole('button', { name: en.InvitationEditor.sectionSettings.addGraduate });

    it('draws the graduates in the banner\'s place, with the title and the buttons', () => {
        renderCover({ event: graduation, graduates, graduatesCtx });
        expect(document.querySelectorAll('[data-graduate-tile]')).toHaveLength(2);
        expect(screen.getByRole('img', { name: 'Μαρία Παπαδοπούλου' })).toHaveAttribute('src', 'https://media.example/m-1.webp');
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(graduation.title);
        expect(session('mainSession')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Gifts' })).toBeTruthy();
        expect(addPhoto()).toBeNull();
    });

    it('wraps each photo in the photo tool', () => {
        const graduatePhotoTool = vi.fn((graduate: Graduate, photo: ReactNode) => <div data-testid={`tool-${graduate.id}`}>{photo}</div>);
        renderCover({ event: graduation, graduates, graduatesCtx, editing: true, graduatePhotoTool });
        expect(screen.getByTestId('tool-g1')).toBeTruthy();
        expect(screen.getByTestId('tool-g2')).toBeTruthy();
    });

    it('offers the host the first graduate in place of the banner', () => {
        const onAddGraduate = vi.fn();
        renderCover({ event: graduation, graduates: [], graduatesCtx, onAddGraduate });
        fireEvent.click(addGraduate()!);
        expect(onAddGraduate).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(graduation.title);
        expect(addPhoto()).toBeNull();
    });

    it('shows a guest the banner until there is a graduate', () => {
        renderCover({ event: graduation, isHost: false, graduates: [], graduatesCtx });
        expect(banner()).toBe(true);
        expect(addGraduate()).toBeNull();
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(graduation.title);
    });

    it('keeps the banner on other event types', () => {
        const onAddGraduate = vi.fn();
        renderCover({ event: storyEvent({ eventType: 'WEDDING' }), graduates, graduatesCtx, onAddGraduate });
        expect(banner()).toBe(true);
        expect(addGraduate()).toBeNull();
        expect(addPhoto()).toBeTruthy();
    });
});
