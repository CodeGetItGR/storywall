import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { type FeedPageTheme, publishFeedPageTheme } from '@/lib/feedPageTheme';
import { THEME_FEED_EVENT_ID } from '@/lib/themeFeed';

const THEME = { presetKey: '', backgroundColor: '#EFE7EC', illustrationUrl: '', titleColor: null, headingFont: null };

function pageWith(fixed: boolean): FeedPageTheme {
    return {
        theme: THEME,
        backdrop: {
            color: '#EFE7EC',
            image: { desktop: 'https://media.example/d.jpg', mobile: 'https://media.example/m.jpg' },
            size: fixed ? 'cover' : '100% auto',
            repeat: fixed ? 'no-repeat' : 'repeat-y',
            position: fixed ? 'center' : 'center top',
            tiled: false,
            fixed,
            cardColor: '#F9F5F7',
        },
        cardColor: '#F9F5F7',
    };
}

function renderSurface(page?: FeedPageTheme | null) {
    render(<ThemeFeedSurface page={page}>content</ThemeFeedSurface>);
    return document.querySelector<HTMLElement>('[data-event-scope]')!;
}

afterEach(() => {
    cleanup();
    publishFeedPageTheme('edit', null);
});

describe('ThemeFeedSurface', () => {
    it("draws the theme's painted picture behind the page, as the event's feed does", () => {
        const root = renderSurface(pageWith(false));
        expect(root).toHaveClass('feed-backdrop');
        expect(root.style.getPropertyValue('--event-bg')).toBe('#EFE7EC');
        expect(root.style.getPropertyValue('--feed-backdrop-mobile')).toBe('url("https://media.example/m.jpg")');
        expect(root.style.getPropertyValue('--feed-backdrop-desktop')).toBe('url("https://media.example/d.jpg")');
        expect(root.querySelector('[data-feed-backdrop-layer]')).toBeNull();
    });

    it("puts a cover picture on a layer that stays still, before the page's content", () => {
        const root = renderSurface(pageWith(true));
        const layer = root.querySelector('[data-feed-backdrop-layer]');
        expect(layer?.nextElementSibling).toHaveClass('feed-backdrop-content');
        expect(layer?.nextElementSibling).toContainElement(screen.getByText('content'));
    });

    it("draws what edit mode publishes for the admin's sample feed when no page is given", () => {
        publishFeedPageTheme('edit', { eventId: THEME_FEED_EVENT_ID, value: pageWith(false) });
        expect(renderSurface().style.getPropertyValue('--feed-backdrop-mobile')).toBe('url("https://media.example/m.jpg")');
    });

    it('draws no picture for a colour alone', () => {
        const root = renderSurface({ theme: THEME });
        expect(root).not.toHaveClass('feed-backdrop');
        expect(root.style.getPropertyValue('--feed-backdrop-mobile')).toBe('');
    });
});
