import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { FeedPageMode } from '@/lib/feedMode';
import type { InvitationSection } from '@/lib/invitation/sections';

import { useFeedSectionJump } from './useFeedSectionJump';

const mocks = vi.hoisted(() => ({ search: '', replacePageUrl: vi.fn() }));

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(mocks.search) }));
vi.mock('@/lib/overlayHistory', () => ({ replacePageUrl: mocks.replacePageUrl }));

const program = { id: 's-program', type: 'program' } as InvitationSection;

function addSection(id: string) {
    const node = document.createElement('div');
    node.dataset.sectionId = id;
    node.scrollIntoView = vi.fn();
    document.body.append(node);
    return node;
}

// Where the section sits in the page: jsdom lays nothing out.
function placeAt(node: HTMLElement, offsetTop: number) {
    Object.defineProperty(node, 'offsetTop', { configurable: true, value: offsetTop });
}

describe('useFeedSectionJump', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    });

    afterEach(() => {
        cleanup();
        document.body.innerHTML = '';
        mocks.search = '';
        vi.clearAllMocks();
        vi.useRealTimers();
    });

    it('scrolls in place on the one page', () => {
        const node = addSection(program.id);
        const { result } = renderHook(() => useFeedSectionJump('single', vi.fn()));
        act(() => result.current(program));
        expect(node.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('switches Social Feed to the Invitation, then scrolls once the section is drawn', () => {
        const selectMode = vi.fn();
        const { result, rerender } = renderHook(({ mode }: { mode: FeedPageMode }) => useFeedSectionJump(mode, selectMode), {
            initialProps: { mode: 'feed' },
        });
        act(() => result.current(program));
        expect(selectMode).toHaveBeenCalledWith('invitation');

        rerender({ mode: 'invitation' });
        const node = addSection(program.id);
        act(() => vi.advanceTimersToNextFrame());
        expect(node.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('opens at a section linked from another page, and takes the link off the address', () => {
        mocks.search = 'view=invitation&section=s-program';
        const { rerender } = renderHook(({ mode }: { mode: FeedPageMode | null }) => useFeedSectionJump(mode, vi.fn()), {
            initialProps: { mode: null as FeedPageMode | null },
        });
        expect(mocks.replacePageUrl).toHaveBeenCalledOnce();
        expect(mocks.replacePageUrl.mock.calls[0][0]).not.toContain('section=');

        // The page knows its mode, then draws the section a few frames later.
        rerender({ mode: 'invitation' });
        act(() => vi.advanceTimersToNextFrame());
        const node = addSection(program.id);
        act(() => vi.advanceTimersToNextFrame());
        expect(node.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('stays with the section while pictures above it still load', () => {
        const node = addSection(program.id);
        placeAt(node, 4178);
        const { result } = renderHook(() => useFeedSectionJump('invitation', vi.fn()));
        act(() => result.current(program));

        placeAt(node, 4686);
        act(() => vi.advanceTimersToNextFrame());
        expect(node.scrollIntoView).toHaveBeenCalledTimes(2);

        act(() => vi.advanceTimersToNextFrame());
        expect(node.scrollIntoView).toHaveBeenCalledTimes(2);
    });

    it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])('leaves the page alone after a %s', (type) => {
        const node = addSection(program.id);
        placeAt(node, 4178);
        const { result } = renderHook(() => useFeedSectionJump('invitation', vi.fn()));
        act(() => result.current(program));

        document.body.dispatchEvent(new Event(type, { bubbles: true }));
        placeAt(node, 4686);
        act(() => vi.advanceTimersToNextFrame());
        expect(node.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('leaves the page alone once it has had time to load', () => {
        const node = addSection(program.id);
        placeAt(node, 4178);
        const { result } = renderHook(() => useFeedSectionJump('invitation', vi.fn()));
        act(() => result.current(program));

        act(() => vi.advanceTimersByTime(5000));
        placeAt(node, 4686);
        act(() => vi.advanceTimersByTime(100));
        expect(node.scrollIntoView).toHaveBeenCalledOnce();
    });

    it('follows only the last section picked', () => {
        const first = addSection('s-first');
        const node = addSection(program.id);
        const { result } = renderHook(() => useFeedSectionJump('invitation', vi.fn()));
        act(() => result.current({ id: 's-first', type: 'program' } as InvitationSection));
        act(() => result.current(program));

        placeAt(first, 300);
        placeAt(node, 4686);
        act(() => vi.advanceTimersToNextFrame());
        expect(first.scrollIntoView).toHaveBeenCalledOnce();
        expect(node.scrollIntoView).toHaveBeenCalledTimes(2);
    });

    it('stops when the page closes', () => {
        const node = addSection(program.id);
        const { result, unmount } = renderHook(() => useFeedSectionJump('invitation', vi.fn()));
        act(() => result.current(program));
        unmount();

        placeAt(node, 4686);
        act(() => vi.advanceTimersToNextFrame());
        expect(node.scrollIntoView).toHaveBeenCalledOnce();
    });
});
