import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePendingFeedTheme } from '@/hooks/usePendingFeedTheme';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { readPendingFeedTheme, rememberPendingFeedTheme } from '@/lib/pendingFeedTheme';

const mocks = vi.hoisted(() => ({
    flag: true,
    layout: { themeSlug: null as string | null, document: null, revision: 0, isLoaded: true, isLoading: false },
    enabledArg: undefined as boolean | undefined,
    switchTo: vi.fn(),
}));

vi.mock('@/providers/FeedEditorFlagProvider', () => ({ useFeedEditorEnabled: () => mocks.flag }));
vi.mock('@/hooks/useFeedLayout', () => ({
    useFeedLayout: (_event: unknown, options: { enabled: boolean }) => {
        mocks.enabledArg = options.enabled;
        return mocks.layout;
    },
}));
vi.mock('@/hooks/useFeedThemeSwitch', () => ({ useFeedThemeSwitch: () => ({ switchTo: mocks.switchTo }) }));

const event = { id: 'e-1' } as unknown as EventDetailResponseDto;

beforeEach(() => {
    window.localStorage.clear();
    mocks.flag = true;
    mocks.layout = { themeSlug: null, document: null, revision: 0, isLoaded: true, isLoading: false };
    mocks.enabledArg = undefined;
    mocks.switchTo.mockReset();
    mocks.switchTo.mockResolvedValue(true);
});

async function run(isHost = true) {
    const hook = renderHook(() => usePendingFeedTheme(event, isHost));
    await act(async () => {});
    return hook;
}

describe('usePendingFeedTheme', () => {
    it('does nothing without an entry', async () => {
        const { result } = await run();
        expect(mocks.switchTo).not.toHaveBeenCalled();
        expect(result.current.showNotice).toBe(false);
    });

    it("keeps the entry for later while the layout can't be read", async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        mocks.layout = { ...mocks.layout, unreadable: true } as typeof mocks.layout;
        const { result } = await run();
        expect(mocks.switchTo).not.toHaveBeenCalled();
        expect(readPendingFeedTheme('e-1')).toBe('rose');
        expect(result.current.showNotice).toBe(false);
    });

    it('forgets an entry the layout already has', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        mocks.layout.themeSlug = 'rose';
        const { result } = await run();
        expect(mocks.switchTo).not.toHaveBeenCalled();
        expect(readPendingFeedTheme('e-1')).toBeNull();
        expect(result.current.showNotice).toBe(false);
    });

    it('tries the theme once and forgets it when it saves', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        const { result } = await run();
        expect(mocks.switchTo).toHaveBeenCalledTimes(1);
        expect(mocks.switchTo).toHaveBeenCalledWith('rose');
        expect(readPendingFeedTheme('e-1')).toBeNull();
        expect(result.current.showNotice).toBe(false);
    });

    it('shows the notice when the retry fails, until dismissed', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        mocks.switchTo.mockResolvedValue(false);
        const { result } = await run();
        expect(result.current.showNotice).toBe(true);
        expect(readPendingFeedTheme('e-1')).toBe('rose');
        act(() => result.current.dismiss());
        expect(result.current.showNotice).toBe(false);
        expect(readPendingFeedTheme('e-1')).toBeNull();
    });

    it('drops the notice once the host has another theme', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        mocks.switchTo.mockResolvedValue(false);
        const { result, rerender } = await run();
        expect(result.current.showNotice).toBe(true);
        mocks.layout = { ...mocks.layout, themeSlug: 'safari' };
        rerender();
        expect(result.current.showNotice).toBe(false);
    });

    it('shows the notice when the switch throws', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        mocks.switchTo.mockRejectedValue(new Error('boom'));
        const { result } = await run();
        expect(result.current.showNotice).toBe(true);
    });

    it('does nothing for a visitor who is not the host', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        const { result } = await run(false);
        expect(mocks.switchTo).not.toHaveBeenCalled();
        expect(mocks.enabledArg).toBe(false);
        expect(readPendingFeedTheme('e-1')).toBe('rose');
        expect(result.current.showNotice).toBe(false);
    });

    it('waits for the layout, then runs', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        mocks.layout = { ...mocks.layout, isLoaded: false };
        const hook = renderHook(() => usePendingFeedTheme(event, true));
        await act(async () => {});
        expect(mocks.switchTo).not.toHaveBeenCalled();
        mocks.layout = { ...mocks.layout, isLoaded: true };
        hook.rerender();
        await act(async () => {});
        expect(mocks.switchTo).toHaveBeenCalledTimes(1);
    });

    it('does not try again on re-renders', async () => {
        rememberPendingFeedTheme('e-1', 'rose');
        mocks.switchTo.mockResolvedValue(false);
        const hook = await run();
        hook.rerender();
        hook.rerender();
        await act(async () => {});
        expect(mocks.switchTo).toHaveBeenCalledTimes(1);
    });
});
