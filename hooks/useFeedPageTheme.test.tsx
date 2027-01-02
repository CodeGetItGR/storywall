import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useEditPageTheme, useFeedPageTheme } from '@/hooks/useFeedPageTheme';
import type { EventDetailResponseDto, EventThemeDto } from '@/lib/api/types';
import { feedPageThemeFor, feedPageThemeSnapshot, publishFeedPageTheme } from '@/lib/feedPageTheme';

const dino: EventThemeDto = {
    presetKey: 'dino-mint',
    backgroundColor: '#BFE6E2',
    illustrationUrl: 'https://media.example/dino.webp',
    titleColor: null,
    headingFont: null,
};
const event = { id: 'e-1', theme: dino } as unknown as EventDetailResponseDto;

afterEach(() => {
    publishFeedPageTheme('feed', null);
    publishFeedPageTheme('edit', null);
});

describe('useFeedPageTheme', () => {
    it('publishes nothing without a background colour', () => {
        const { result } = renderHook(() => useFeedPageTheme(event, null));
        expect(feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')).toBeNull();
        expect(result.current).toBe(event);
    });

    it("puts the feed's background colour on the page, and clears it when the feed goes", () => {
        const { unmount } = renderHook(() => useFeedPageTheme(event, '#F5E6D3'));
        expect(feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')?.theme?.backgroundColor).toBe('#F5E6D3');
        unmount();
        expect(feedPageThemeSnapshot().feed).toBeUndefined();
        expect(feedPageThemeSnapshot().edit).toBeUndefined();
    });

    it("draws the cover in edit mode's held preset, and drops it when edit mode closes", () => {
        const held: EventThemeDto = { ...dino, presetKey: 'rose', illustrationUrl: 'https://media.example/rose.webp' };
        const feed = renderHook(() => useFeedPageTheme(event, null));
        const edit = renderHook(() => useEditPageTheme('e-1', held, undefined));
        feed.rerender();
        expect(feed.result.current.theme).toEqual(held);
        edit.unmount();
        feed.rerender();
        expect(feed.result.current).toBe(event);
        expect(feedPageThemeSnapshot().feed).toBeUndefined();
        expect(feedPageThemeSnapshot().edit).toBeUndefined();
    });
});

describe('useFeedPageTheme with the default look', () => {
    it('publishes the wash, and drops it with the look: on Social Feed, or on a theme tried on in edit mode', () => {
        const plain = { ...event, theme: null } as EventDetailResponseDto;
        const wash = () => feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')?.wash;
        const feed = renderHook(({ gradient }) => useFeedPageTheme(plain, null, null, gradient), { initialProps: { gradient: 'g' as string | null } });
        expect(wash()).toBe('g');
        const edit = renderHook(() => useEditPageTheme('e-1', dino, undefined, null, null));
        expect(wash()).toBeUndefined();
        edit.unmount();
        expect(wash()).toBe('g');
        feed.rerender({ gradient: null });
        expect(feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')).toBeNull();
    });
});

describe('useFeedPageTheme with a Save my date theme', () => {
    it('publishes the backdrop of a Save my date theme, and the edit slot wins', () => {
        const saved = { color: '#EFE7EC', image: null, size: '100% auto', repeat: 'repeat-y', position: 'center top', tiled: false, fixed: false, cardColor: '#F9F5F7' };
        const edited = { ...saved, color: '#E1F0EC', cardColor: '#F3F9F7' };
        renderHook(() => useFeedPageTheme(event, null, saved));
        expect(feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')?.backdrop).toEqual(saved);
        const edit = renderHook(() => useEditPageTheme('e-1', dino, undefined, edited));
        expect(feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')?.backdrop).toEqual(edited);
        edit.unmount();
        expect(feedPageThemeFor(feedPageThemeSnapshot(), 'e-1')?.backdrop).toEqual(saved);
    });
});
