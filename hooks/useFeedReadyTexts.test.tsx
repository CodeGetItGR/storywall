import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useStore } from 'zustand';

import { useFeedReadyTexts } from '@/hooks/useFeedReadyTexts';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { createInvitationEditorStore } from '@/lib/invitation/editorStore';
import { SAMPLE_SECTIONS, SAMPLE_THEME } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

const apiGet = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/client', () => ({ api: { get: (...args: unknown[]) => apiGet(...args) } }));

const invitation = { ...(SAMPLE_SECTIONS.invitation as InvitationSection), id: 'inv' };
const dressCode = { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' };
const TEXTS = [
    { id: 't1', body: 'Με μεγάλη χαρά\nσας προσκαλούμε' },
    { id: 't2', body: 'Μαζί με τις οικογένειές μας' },
];

function setup(firstOpen: string | null, locale = 'el') {
    // The block whose sheet is open; null: no sheet.
    let openId = firstOpen;
    const base = defaultFeedLayout();
    const store = createInvitationEditorStore({ ...base, sections: [...base.sections, invitation, dressCode] });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <NextIntlClientProvider locale={locale} messages={{}}>
            <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </NextIntlClientProvider>
    );
    const hook = renderHook(
        () => {
            const document = useStore(store, (state) => state.document);
            const section = document.sections.find((item) => item.id === openId) ?? null;
            return useFeedReadyTexts(store, section, SAMPLE_THEME, 'WEDDING');
        },
        { wrapper },
    );
    const text = () => {
        const found = store.getState().document.sections.find((item) => item.id === 'inv');
        return found?.type === 'invitation' ? found.data.text : null;
    };
    const openSheet = (id: string | null) => {
        openId = id;
        hook.rerender();
    };
    return { store, text, openSheet, ...hook };
}

beforeEach(() => apiGet.mockReset());

describe('useFeedReadyTexts', () => {
    it('offers nothing, and reads nothing, on another block', async () => {
        const { result } = setup('dress');
        await act(async () => {});
        expect(result.current).toBeNull();
        expect(apiGet).not.toHaveBeenCalled();
    });

    it("reads the event type's texts in the app's language", async () => {
        apiGet.mockResolvedValue(TEXTS);
        const { result } = setup('inv', 'en');
        await waitFor(() => expect(result.current?.texts).toEqual(TEXTS));
        expect(apiGet).toHaveBeenCalledWith('/api/invitation-texts?eventType=WEDDING&language=en');
    });

    it('hides the row when there are no texts', async () => {
        apiGet.mockResolvedValue([]);
        const { result } = setup('inv');
        await waitFor(() => expect(apiGet).toHaveBeenCalled());
        await act(async () => {});
        expect(result.current).toBeNull();
    });

    it('puts a picked text in the section as one undo step, and keeps the list open', async () => {
        apiGet.mockResolvedValue(TEXTS);
        const { result, store, text } = setup('inv');
        await waitFor(() => expect(result.current).not.toBeNull());
        const before = text();

        act(() => result.current?.openList());
        expect(result.current?.listOpen).toBe(true);
        act(() => result.current?.pick(TEXTS[0]));
        expect(text()).toBe(TEXTS[0].body);
        expect(result.current?.currentText).toBe(TEXTS[0].body);
        expect(result.current?.listOpen).toBe(true);

        act(() => result.current?.pick(TEXTS[1]));
        expect(text()).toBe(TEXTS[1].body);
        act(() => store.getState().undo());
        expect(text()).toBe(TEXTS[0].body);
        act(() => store.getState().undo());
        expect(text()).toBe(before);
    });

    it('adds no undo step when the picked text is already there', async () => {
        apiGet.mockResolvedValue(TEXTS);
        const { result, store, text } = setup('inv');
        await waitFor(() => expect(result.current).not.toBeNull());
        const before = text();

        act(() => result.current?.pick(TEXTS[0]));
        act(() => result.current?.pick(TEXTS[0]));
        act(() => store.getState().undo());
        expect(text()).toBe(before);
    });

    it('goes back to the settings with Back', async () => {
        apiGet.mockResolvedValue(TEXTS);
        const { result } = setup('inv');
        await waitFor(() => expect(result.current).not.toBeNull());
        act(() => result.current?.openList());
        act(() => result.current?.closeList());
        expect(result.current?.listOpen).toBe(false);
    });

    it('opens the sheet on its settings again after it was closed with the list open', async () => {
        apiGet.mockResolvedValue(TEXTS);
        const { result, openSheet } = setup('inv');
        await waitFor(() => expect(result.current).not.toBeNull());
        act(() => result.current?.openList());
        act(() => openSheet(null));
        expect(result.current).toBeNull();
        act(() => openSheet('inv'));
        expect(result.current?.listOpen).toBe(false);
    });

    it('shows a failed read, and tries again', async () => {
        apiGet.mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(TEXTS);
        const { result } = setup('inv');
        await waitFor(() => expect(result.current?.failed).toBe(true));
        act(() => result.current?.retry());
        await waitFor(() => expect(result.current?.texts).toEqual(TEXTS));
        expect(result.current?.failed).toBe(false);
        expect(apiGet).toHaveBeenCalledTimes(2);
    });
});
