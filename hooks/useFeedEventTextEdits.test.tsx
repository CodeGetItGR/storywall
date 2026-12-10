import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedEventTextEdits } from '@/hooks/useFeedEventTextEdits';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';

const mocks = vi.hoisted(() => ({ mutateAsync: vi.fn() }));

vi.mock('@/hooks/useEvent', () => ({ useUpdateEvent: () => ({ mutateAsync: mocks.mutateAsync }) }));
vi.mock('@/hooks/useAppConfig', () => ({ useAppConfig: () => ({ data: { contentLimits: { eventTitleMaxLength: 10 } } }) }));

const saved = { id: 'e-1', title: 'Our day' };

// The event's title typed on the feed (KAN-279): held until Save, then sent to the event.
describe('useFeedEventTextEdits', () => {
    let store = createInvitationEditorStore(defaultFeedLayout());
    beforeEach(() => {
        store = createInvitationEditorStore(defaultFeedLayout());
        mocks.mutateAsync.mockReset().mockResolvedValue({});
    });

    it('holds what is typed and sends it on Save', async () => {
        const { result } = renderHook(() => useFeedEventTextEdits(saved, 'Title', store));
        expect(result.current.dirty).toBe(false);
        act(() => result.current.titleText.onChange('Our big day'.slice(0, 9)));
        expect(result.current.dirty).toBe(true);
        expect(mocks.mutateAsync).not.toHaveBeenCalled();
        await act(() => result.current.save());
        expect(mocks.mutateAsync).toHaveBeenCalledWith({ title: 'Our big d' });
    });

    it('keeps to the length limit', () => {
        const { result } = renderHook(() => useFeedEventTextEdits(saved, 'Title', store));
        act(() => result.current.titleText.onChange('A much longer title'));
        expect(result.current.titleText.value).toBe('A much lon');
        expect(result.current.titleText.maxLength).toBe(10);
        expect(result.current.titleText.label).toBe('Title');
    });

    it('never sends an empty title, and brings the saved one back when typing ends', async () => {
        const { result } = renderHook(() => useFeedEventTextEdits(saved, 'Title', store));
        act(() => result.current.titleText.onChange('  '));
        expect(result.current.dirty).toBe(false);
        act(() => result.current.titleText.onDone?.());
        expect(result.current.titleText.value).toBe('Our day');
        await act(() => result.current.save());
        expect(mocks.mutateAsync).not.toHaveBeenCalled();
    });

    // KAN-329: the typed title is in the editor's history.
    it('makes one undo step of a burst of typing, and undo brings the saved title back', () => {
        const { result } = renderHook(() => useFeedEventTextEdits(saved, 'Title', store));
        act(() => result.current.titleText.onChange('Our d'));
        act(() => result.current.titleText.onChange('Our da'));
        expect(store.getState().past).toHaveLength(1);
        act(() => store.getState().undo());
        expect(result.current.titleText.value).toBe('Our day');
        expect(result.current.dirty).toBe(false);
    });

    it('takes the title saved meanwhile from the Settings row', () => {
        const { result, rerender } = renderHook(({ event }) => useFeedEventTextEdits(event, 'Title', store), { initialProps: { event: saved } });
        act(() => result.current.titleText.onChange('Typed'));
        rerender({ event: { ...saved, title: 'Saved else' } });
        expect(result.current.titleText.value).toBe('Saved else');
        expect(result.current.dirty).toBe(false);
    });
});
