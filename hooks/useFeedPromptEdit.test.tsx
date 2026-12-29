import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/client';
import { newerFeedLayout } from '@/lib/invitation/__fixtures__/newerLayout';
import { DRAFT_REVISION_STALE_ERROR_CODE } from '@/lib/invitation/drafts';

import { useFeedPromptEdit } from './useFeedPromptEdit';

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/api/client', async (original) => ({ ...(await original<typeof import('@/lib/api/client')>()), api }));
vi.mock('@/hooks/useFeedStart', () => ({ useFeedStart: () => undefined }));
vi.mock('next-intl', () => ({ useLocale: () => 'el' }));

const event = { id: 'e-1', theme: null, eventType: 'WEDDING', modules: [], createdAt: '2026-01-01T00:00:00Z' } as never;
const PRESETS_URL = '/api/invitation-texts?eventType=WEDDING&language=el&kind=PHOTO_PROMPT';
const LAYOUT_URL = '/api/events/e-1/feed-layout';

type Saved = { revision: number; document: { sections: { type: string; visible: boolean; data: { text?: string } }[] } };

function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>;
}

function submitEvent() {
    return { preventDefault: vi.fn() } as unknown as React.SubmitEvent<HTMLFormElement>;
}

// The layout read answers 404 (nothing saved yet) unless a test says otherwise; the presets answer an empty list.
function answer(layouts: (() => unknown)[] = [], presets: () => unknown = () => []) {
    api.get.mockImplementation(async (url: string) => {
        if (url === PRESETS_URL) return presets();
        if (url === LAYOUT_URL) {
            const next = layouts.shift();
            if (next) return next();
            throw new ApiError(404, null);
        }
        throw new Error(`unexpected ${url}`);
    });
}

function savedPrompt(call: number) {
    const request = api.put.mock.calls[call][1] as Saved;
    return { revision: request.revision, prompt: request.document.sections.find((section) => section.type === 'feedPrompt') };
}

describe('useFeedPromptEdit', () => {
    beforeEach(() => {
        api.get.mockReset();
        api.put.mockReset();
        answer();
    });

    it('opens on the prompt guests see and closes on cancel', () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, 'Η τούρτα', true), { wrapper });
        expect(result.current.draft).toBeNull();
        act(() => result.current.open());
        expect(result.current.draft).toBe('Η τούρτα');
        act(() => result.current.cancel());
        expect(result.current.draft).toBeNull();
    });

    it('starts empty when guests see no prompt, as while the host has hidden it', () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        expect(result.current.draft).toBe('');
    });

    it('drops the draft when editing turns off, so it does not come back when editing turns on again', () => {
        const { result, rerender } = renderHook(({ enabled }) => useFeedPromptEdit(event, 'x', enabled), { wrapper, initialProps: { enabled: true } });
        act(() => result.current.open());
        act(() => result.current.change({ currentTarget: { value: 'Η τούρτα' } } as never));
        rerender({ enabled: false });
        expect(result.current.draft).toBeNull();
        rerender({ enabled: true });
        expect(result.current.draft).toBeNull();
        act(() => result.current.open());
        expect(result.current.draft).toBe('x');
    });

    it('never opens for someone who cannot edit', () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, 'Η τούρτα', false), { wrapper });
        act(() => result.current.open());
        expect(result.current.draft).toBeNull();
        expect(api.get).not.toHaveBeenCalled();
    });

    it('saves the new text into the latest layout, shown, and closes', async () => {
        api.put.mockResolvedValueOnce({ revision: 1, updatedAt: 'now' });
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        act(() => result.current.pick('Τον πρώτο χορό'));
        await act(async () => result.current.submit(submitEvent()));
        expect(api.put).toHaveBeenCalledOnce();
        expect(api.put.mock.calls[0][0]).toBe(LAYOUT_URL);
        const { revision, prompt } = savedPrompt(0);
        expect(revision).toBe(0);
        expect(prompt?.data.text).toBe('Τον πρώτο χορό');
        expect(prompt?.visible).toBe(true);
        await waitFor(() => expect(result.current.draft).toBeNull());
    });

    it("never saves over a layout it can't read, and keeps the box open", async () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, 'x', true), { wrapper });
        act(() => result.current.open());
        answer([() => newerFeedLayout()]);
        await act(async () => result.current.submit(submitEvent()));
        expect(api.put).not.toHaveBeenCalled();
        expect(result.current.draft).toBe('x');
        expect(result.current.failed).toBe(true);
    });

    it('reads the layout again and tries once more when another save came first', async () => {
        const stale = new ApiError(409, { status: 409, errorCode: DRAFT_REVISION_STALE_ERROR_CODE });
        api.put.mockRejectedValueOnce(stale).mockResolvedValueOnce({ revision: 6, updatedAt: 'now' });
        const { result } = renderHook(() => useFeedPromptEdit(event, 'x', true), { wrapper });
        act(() => result.current.open());
        answer([
            () => {
                throw new ApiError(404, null);
            },
            () => ({ revision: 5, themeSlug: null, document: { schemaVersion: 1, themeId: 'wall', overrides: {}, sections: [] } }),
        ]);
        await act(async () => result.current.submit(submitEvent()));
        expect(api.put).toHaveBeenCalledTimes(2);
        expect(savedPrompt(1).revision).toBe(5);
        expect(savedPrompt(1).prompt?.data.text).toBe('x');
        expect(result.current.draft).toBeNull();
        expect(result.current.failed).toBe(false);
    });

    it('keeps the box open with the error when the save fails', async () => {
        api.put.mockRejectedValueOnce(new ApiError(500, 'boom'));
        const { result } = renderHook(() => useFeedPromptEdit(event, 'x', true), { wrapper });
        act(() => result.current.open());
        await act(async () => result.current.submit(submitEvent()));
        expect(result.current.draft).toBe('x');
        expect(result.current.failed).toBe(true);
        expect(api.put).toHaveBeenCalledOnce();
    });

    it('saves once for two taps in a row', async () => {
        api.put.mockResolvedValue({ revision: 1, updatedAt: 'now' });
        const { result } = renderHook(() => useFeedPromptEdit(event, 'x', true), { wrapper });
        act(() => result.current.open());
        await act(async () => {
            void result.current.submit(submitEvent());
            await result.current.submit(submitEvent());
        });
        await waitFor(() => expect(result.current.draft).toBeNull());
        expect(api.put).toHaveBeenCalledOnce();
    });

    it('keeps typed and picked text on one line, cut to 80 characters', () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        act(() => result.current.change({ currentTarget: { value: 'α'.repeat(90) } } as never));
        expect(result.current.draft).toBe('α'.repeat(80));
        act(() => result.current.change({ currentTarget: { value: 'Η τούρτα \n και ο χορός' } } as never));
        expect(result.current.draft).toBe('Η τούρτα και ο χορός');
        act(() => result.current.pick('Τον πρώτο\nχορό'));
        expect(result.current.draft).toBe('Τον πρώτο χορό');
    });

    it('starts from the saved prompt, on one line', () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, 'Η τούρτα\nκαι ο χορός', true), { wrapper });
        act(() => result.current.open());
        expect(result.current.draft).toBe('Η τούρτα και ο χορός');
    });

    it('asks for the photo prompt presets in the app language only while open, and offers them', async () => {
        answer([], () => [{ id: 't-1', kind: 'PHOTO_PROMPT', body: 'Η τούρτα' }]);
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        expect(api.get).not.toHaveBeenCalledWith(PRESETS_URL);
        expect(result.current.presets).toBeNull();
        act(() => result.current.open());
        expect(api.get).toHaveBeenCalledWith(PRESETS_URL);
        await waitFor(() => expect(result.current.presets?.texts).toEqual([{ id: 't-1', kind: 'PHOTO_PROMPT', body: 'Η τούρτα' }]));
        act(() => result.current.presets?.toggleList());
        expect(result.current.presets?.listOpen).toBe(true);
        act(() => result.current.pick('Η τούρτα'));
        expect(result.current.draft).toBe('Η τούρτα');
        expect(result.current.presets?.listOpen).toBe(false);
    });

    it('offers no presets row when there are none, and a retry when they fail', async () => {
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        await waitFor(() => expect(api.get).toHaveBeenCalledWith(PRESETS_URL));
        expect(result.current.presets).toBeNull();

        answer([], () => {
            throw new ApiError(500, null);
        });
        const failing = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => failing.result.current.open());
        await waitFor(() => expect(failing.result.current.presets?.failed).toBe(true));
    });

    it('offers no presets row when the server sends texts that are not marked as photo prompts, as one from before KAN-344', async () => {
        const fetched = vi.fn(() => [
            { id: 'i-1', body: 'Σας προσκαλούμε στον γάμο μας' },
            { id: 'i-2', kind: 'INVITATION', body: 'Ελάτε να γιορτάσουμε μαζί' },
        ]);
        answer([], fetched);
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        await waitFor(() => expect(fetched).toHaveBeenCalled());
        // Lets the answer reach the query and the hook render with it.
        await act(async () => {});
        expect(result.current.presets).toBeNull();
    });

    it('offers only the texts marked as photo prompts', async () => {
        answer([], () => [
            { id: 'i-1', body: 'Σας προσκαλούμε' },
            { id: 'p-1', kind: 'PHOTO_PROMPT', body: 'Τον πρώτο χορό' },
        ]);
        const { result } = renderHook(() => useFeedPromptEdit(event, '', true), { wrapper });
        act(() => result.current.open());
        await waitFor(() => expect(result.current.presets?.texts).toEqual([{ id: 'p-1', kind: 'PHOTO_PROMPT', body: 'Τον πρώτο χορό' }]));
    });
});

// The post's pencil and text box as FeedPromptPost wires them, without its looks. Without editing, no pencil.
function PromptHarness({ enabled = true }: { enabled?: boolean }) {
    const { pencil, ...edit } = useFeedPromptEdit(event, 'x', enabled);
    if (!enabled) return <p>off</p>;
    if (edit.draft === null) {
        return (
            <button type="button" ref={pencil} onClick={edit.open}>
                pencil
            </button>
        );
    }
    return (
        <form onSubmit={edit.submit}>
            <textarea aria-label="prompt" value={edit.draft} onChange={edit.change} onKeyDown={edit.keyDown} readOnly={edit.saving} autoFocus />
            <button type="button" onClick={edit.cancel}>
                cancel
            </button>
        </form>
    );
}

function renderHarness() {
    return render(<PromptHarness />, { wrapper });
}

describe('useFeedPromptEdit keys and focus', () => {
    beforeEach(() => {
        api.get.mockReset();
        api.put.mockReset();
        answer();
    });
    afterEach(cleanup);

    it('leaves focus alone as the post first draws', () => {
        renderHarness();
        expect(document.activeElement).toBe(document.body);
    });

    it('gives the pencil focus back after Cancel', () => {
        renderHarness();
        fireEvent.click(screen.getByRole('button', { name: 'pencil' }));
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'pencil' }));
    });

    it('cancels with Escape', () => {
        renderHarness();
        fireEvent.click(screen.getByRole('button', { name: 'pencil' }));
        fireEvent.keyDown(screen.getByRole('textbox', { name: 'prompt' }), { key: 'Escape' });
        expect(screen.queryByRole('textbox')).toBeNull();
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'pencil' }));
        expect(api.put).not.toHaveBeenCalled();
    });

    it('saves with Enter instead of starting a new line, then gives the pencil focus back', async () => {
        api.put.mockResolvedValueOnce({ revision: 1, updatedAt: 'now' });
        renderHarness();
        fireEvent.click(screen.getByRole('button', { name: 'pencil' }));
        const box = screen.getByRole('textbox', { name: 'prompt' });
        fireEvent.change(box, { target: { value: 'Η τούρτα' } });
        const enter = fireEvent.keyDown(box, { key: 'Enter' });
        // false: the key's default (a new line) was prevented.
        expect(enter).toBe(false);
        const pencil = await screen.findByRole('button', { name: 'pencil' });
        expect(document.activeElement).toBe(pencil);
        expect(api.put).toHaveBeenCalledOnce();
        expect(savedPrompt(0).prompt?.data.text).toBe('Η τούρτα');
    });

    it('makes the box read-only while saving, and Escape does not cancel the save', async () => {
        let finish: (value: unknown) => void = () => undefined;
        api.put.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
        renderHarness();
        fireEvent.click(screen.getByRole('button', { name: 'pencil' }));
        const box = screen.getByRole('textbox', { name: 'prompt' }) as HTMLTextAreaElement;
        fireEvent.keyDown(box, { key: 'Enter' });
        await waitFor(() => expect(box.readOnly).toBe(true));
        fireEvent.keyDown(box, { key: 'Escape' });
        fireEvent.click(screen.getByRole('button', { name: 'cancel' }));
        expect(screen.getByRole('textbox', { name: 'prompt' })).toBe(box);
        await act(async () => finish({ revision: 1, updatedAt: 'now' }));
        expect(await screen.findByRole('button', { name: 'pencil' })).toBeTruthy();
        expect(api.put).toHaveBeenCalledOnce();
    });

    it('leaves focus alone when editing turned off during the save and the pencil comes back later', async () => {
        let finish: (value: unknown) => void = () => undefined;
        api.put.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
        const { rerender } = render(<PromptHarness />, { wrapper });
        fireEvent.click(screen.getByRole('button', { name: 'pencil' }));
        fireEvent.keyDown(screen.getByRole('textbox', { name: 'prompt' }), { key: 'Enter' });
        await waitFor(() => expect(api.put).toHaveBeenCalledOnce());
        rerender(<PromptHarness enabled={false} />);
        await act(async () => finish({ revision: 1, updatedAt: 'now' }));
        const outside = document.createElement('button');
        document.body.append(outside);
        outside.focus();
        rerender(<PromptHarness />);
        expect(screen.getByRole('button', { name: 'pencil' })).not.toBe(document.activeElement);
        expect(document.activeElement).toBe(outside);
        outside.remove();
    });
});
