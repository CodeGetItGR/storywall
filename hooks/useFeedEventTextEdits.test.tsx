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

    describe('with a source that saves by itself', () => {
        // Its event has each title as soon as it is sent.
        function autosaved() {
            const sent: string[] = [];
            let shown = saved;
            const send = (title: string) => {
                sent.push(title);
                shown = { ...shown, title };
            };
            const view = renderHook(() => useFeedEventTextEdits(shown, 'Title', store, { send }));
            const type = (value: string) => {
                act(() => view.result.current.titleText.onChange(value));
                view.rerender();
            };
            const saveElsewhere = (title: string) => {
                shown = { ...shown, title };
                view.rerender();
            };
            return { ...view, sent, type, saveElsewhere };
        }

        it('sends what is typed, never an empty title, and undo goes back to the first one', () => {
            const { result, rerender, sent, type } = autosaved();
            type('Our d');
            type('Our da');
            type('');
            expect(sent).toEqual(['Our d', 'Our da']);
            act(() => store.getState().undo());
            rerender();
            expect(result.current.titleText.value).toBe('Our day');
            expect(sent.at(-1)).toBe('Our day');
            act(() => store.getState().redo());
            type('Our da');
            expect(result.current.titleText.value).toBe('Our da');
            expect(mocks.mutateAsync).not.toHaveBeenCalled();
        });

        it('takes a title saved from the Settings row, also one typed before', () => {
            const { result, sent, type, saveElsewhere } = autosaved();
            type('Typed');
            type('Typed two');
            saveElsewhere('Typed');
            expect(result.current.titleText.value).toBe('Typed');
            expect(sent).toEqual(['Typed', 'Typed two']);
        });
    });

    it('takes the title saved meanwhile from the Settings row', () => {
        const { result, rerender } = renderHook(({ event }) => useFeedEventTextEdits(event, 'Title', store), { initialProps: { event: saved } });
        act(() => result.current.titleText.onChange('Typed'));
        rerender({ event: { ...saved, title: 'Saved else' } });
        expect(result.current.titleText.value).toBe('Saved else');
        expect(result.current.dirty).toBe(false);
    });
});
