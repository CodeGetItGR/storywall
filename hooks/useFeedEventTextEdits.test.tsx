import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useFeedEventTextEdits } from '@/hooks/useFeedEventTextEdits';

const mocks = vi.hoisted(() => ({ mutateAsync: vi.fn() }));

vi.mock('@/hooks/useEvent', () => ({ useUpdateEvent: () => ({ mutateAsync: mocks.mutateAsync }) }));
vi.mock('@/hooks/useAppConfig', () => ({
    useAppConfig: () => ({ data: { contentLimits: { eventTitleMaxLength: 10, eventDescriptionMaxLength: 20 } } }),
}));

const labels = { title: 'Title', description: 'Description' };
const saved = { id: 'e-1', title: 'Our day', description: 'Hello' };

// The event's title and Description typed on the feed (KAN-279): held until Save, then sent in one change.
describe('useFeedEventTextEdits', () => {
    beforeEach(() => {
        mocks.mutateAsync.mockReset().mockResolvedValue({});
    });

    it('holds what is typed and sends only what changed', async () => {
        const { result } = renderHook(() => useFeedEventTextEdits(saved, labels));
        expect(result.current.dirty).toBe(false);
        act(() => result.current.descriptionText.onChange('Welcome'));
        expect(result.current.dirty).toBe(true);
        expect(mocks.mutateAsync).not.toHaveBeenCalled();
        await act(() => result.current.save());
        expect(mocks.mutateAsync).toHaveBeenCalledWith({ description: 'Welcome' });
    });

    it('keeps to the length limits', () => {
        const { result } = renderHook(() => useFeedEventTextEdits(saved, labels));
        act(() => result.current.titleText.onChange('A much longer title'));
        expect(result.current.titleText.value).toBe('A much lon');
        expect(result.current.titleText.maxLength).toBe(10);
        expect(result.current.descriptionText.maxLength).toBe(20);
    });

    it('never sends an empty title, and brings the saved one back when typing ends', async () => {
        const { result } = renderHook(() => useFeedEventTextEdits(saved, labels));
        act(() => result.current.titleText.onChange('  '));
        expect(result.current.dirty).toBe(false);
        act(() => result.current.titleText.onDone?.());
        expect(result.current.titleText.value).toBe('Our day');
        await act(() => result.current.save());
        expect(mocks.mutateAsync).not.toHaveBeenCalled();
    });

    it('takes the text saved meanwhile from a Settings row', () => {
        const { result, rerender } = renderHook(({ event }) => useFeedEventTextEdits(event, labels), { initialProps: { event: saved } });
        act(() => result.current.titleText.onChange('Typed'));
        rerender({ event: { ...saved, title: 'Saved elsewhere' } });
        expect(result.current.titleText.value).toBe('Saved elsewhere');
        expect(result.current.dirty).toBe(false);
    });
});
