import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { expect, it, vi } from 'vitest';

import { useWishForm } from '@/hooks/useWishForm';

const typed = (value: string) => ({ target: { value } }) as React.ChangeEvent<HTMLTextAreaElement>;
const submitted = () => ({ preventDefault: vi.fn() }) as unknown as React.SubmitEvent<HTMLFormElement>;
const start = (onSend: (message: string) => Promise<void> = vi.fn(async () => {}), maxLength = 2000) =>
    renderHook(() => useWishForm({ maxLength, onSend })).result;

it('sends what was written, without the spaces around it, and is ready for another', async () => {
    const onSend = vi.fn(async () => {});
    const form = start(onSend);
    act(() => form.current.change(typed('  Να ζήσεις! ')));
    await act(() => form.current.submit(submitted()));
    expect(onSend).toHaveBeenCalledExactlyOnceWith('Να ζήσεις!');
    expect(form.current).toMatchObject({ message: '', isSending: false, isSent: true, error: null });
});

it.each(['', '   ', '\n'])('sends nothing when nothing is written (%j)', async (message) => {
    const onSend = vi.fn(async () => {});
    const form = start(onSend);
    act(() => form.current.change(typed(message)));
    await act(() => form.current.submit(submitted()));
    expect(onSend).not.toHaveBeenCalled();
    expect(form.current.isSent).toBe(false);
});

it('is off while a wish is on its way, so it goes once', async () => {
    let arrive = () => {};
    const onSend = vi.fn(() => new Promise<void>((resolve) => (arrive = resolve)));
    const form = start(onSend);
    act(() => form.current.change(typed('Μία')));
    act(() => void form.current.submit(submitted()));
    expect(form.current.isSending).toBe(true);
    await act(() => form.current.submit(submitted()));
    expect(onSend).toHaveBeenCalledTimes(1);
    await act(async () => arrive());
    expect(form.current.isSending).toBe(false);
});

it('keeps the text when it can’t be sent, and forgets why at the next try', async () => {
    const failure = new Error('offline');
    const onSend = vi.fn(async () => {}).mockRejectedValueOnce(failure);
    const form = start(onSend);
    act(() => form.current.change(typed('Να ζήσεις!')));
    await act(() => form.current.submit(submitted()));
    expect(form.current).toMatchObject({ message: 'Να ζήσεις!', isSending: false, isSent: false, error: failure });
    await act(() => form.current.submit(submitted()));
    expect(form.current).toMatchObject({ message: '', isSent: true, error: null });
});

it('says no more that one was sent when the next is written', async () => {
    const form = start();
    act(() => form.current.change(typed('Μία')));
    await act(() => form.current.submit(submitted()));
    act(() => form.current.change(typed('Κ')));
    expect(form.current).toMatchObject({ message: 'Κ', isSent: false });
});

it('cuts what is pasted at the limit', () => {
    const form = start(undefined, 5);
    act(() => form.current.change(typed('Hello there')));
    expect(form.current.message).toBe('Hello');
});
