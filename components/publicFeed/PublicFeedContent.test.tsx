import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { Suspense } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PublicFeedContent } from '@/components/publicFeed/PublicFeedContent';
import { INVITATION_SCHEMA_VERSION } from '@/lib/invitation/document';
import { buildRenderContext } from '@/lib/invitation/render';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import { OPENING_SINCE } from '@/lib/openings/openings';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('@/hooks/useIsDemoRoute', () => ({ useIsDemoRoute: () => false }));
vi.mock('@/hooks/usePublicFeedParts', () => ({ usePublicFeedParts: () => ({}) }));
// next/font only works when Next compiles the file.
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('@/lib/openings/registry', () => ({ OPENINGS: { envelope: () => Promise.resolve(() => null) } }));
vi.mock('@/lib/openings/loadPicture', () => ({ loadPicture: () => Promise.resolve() }));
vi.mock('@/components/feed/FeedPageSkeleton', () => ({ FeedPageSkeleton: () => <div data-testid="skeleton" /> }));
vi.mock('@/components/feed/EventInfoSection', () => ({ EventInfoSection: () => null }));
vi.mock('@/components/feed/membersOnly/MembersOnlyLock', () => ({ MembersOnlyLock: () => null }));

// A part of the page that loads its code only once drawn: it suspends until the test lets it arrive.
const latePart = vi.hoisted(() => ({ wait: null as Promise<void> | null, asked: vi.fn() }));
vi.mock('@/components/feed/layout/FeedTop', () => ({
    FeedTop: () => {
        if (latePart.wait) {
            latePart.asked();
            throw latePart.wait;
        }
        return <div data-testid="top" />;
    },
}));

// How often an opening is put on the screen: one that is mounted twice starts over.
const overlay = vi.hoisted(() => ({ mounts: vi.fn() }));
vi.mock('@/components/openings/OpeningOverlay', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/components/openings/OpeningOverlay')>();
    const { createElement, useEffect } = await import('react');
    return {
        OpeningOverlay: (props: Parameters<typeof actual.OpeningOverlay>[0]) => {
            useEffect(() => overlay.mounts(), []);
            return createElement(actual.OpeningOverlay, props);
        },
    };
});

type View = Parameters<typeof PublicFeedContent>[0]['view'];
const view = {
    event: {
        id: 'public-1',
        title: 'Maria & Nikos',
        eventType: 'WEDDING',
        createdAt: OPENING_SINCE,
        schedule: { startAt: null, timezone: 'Europe/Athens' },
        sessions: [],
    },
    realEventId: 'e-1',
    top: {
        opening: 'envelope',
        ctx: buildRenderContext(
            { schemaVersion: INVITATION_SCHEMA_VERSION, themeId: 't', overrides: {}, sections: [] },
            SAMPLE_THEME,
            (id) => `/${id}.webp`,
        ),
        backdrop: null,
        pageBackground: null,
        defaultLook: null,
        themeId: 't',
        frame: { cover: SAMPLE_SECTIONS.feedCover },
        lang: 'en',
        fontFaces: '',
    },
    mode: 'invitation',
    rsvp: { view: 'none' },
    joinHref: '/q/t',
} as unknown as View;

afterEach(() => {
    cleanup();
    latePart.wait = null;
    window.localStorage.clear();
});

describe('PublicFeedContent opening (KAN-349)', () => {
    it('stays on the screen while a part of the page is still loading', async () => {
        let arrive = () => {};
        latePart.wait = new Promise<void>((resolve) => (arrive = resolve));
        render(
            // The route's own boundary
            <Suspense fallback={<div data-testid="route-loading" />}>
                <PublicFeedContent view={view} />
            </Suspense>,
        );
        await waitFor(() => expect(latePart.asked).toHaveBeenCalled());
        expect(screen.getByRole('dialog', { hidden: true })).toBeVisible();
        expect(screen.queryByTestId('route-loading')).toBeNull();

        latePart.wait = null;
        await act(async () => arrive());
        await waitFor(() => expect(screen.getByTestId('top')).toBeInTheDocument());
        expect(overlay.mounts).toHaveBeenCalledTimes(1);
    });
});
