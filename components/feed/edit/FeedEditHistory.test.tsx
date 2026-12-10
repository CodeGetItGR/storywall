import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedEditHistory } from '@/components/feed/edit/FeedEditHistory';
import en from '@/messages/en.json';

function renderHistory(props: Partial<ComponentProps<typeof FeedEditHistory>> = {}) {
    const handlers = { onUndo: vi.fn(), onRedo: vi.fn() };
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedEditHistory canUndo canRedo {...handlers} {...props} />
        </NextIntlClientProvider>,
    );
    return handlers;
}

const undo = () => screen.getByRole('button', { name: en.InvitationEditor.undo });
const redo = () => screen.getByRole('button', { name: en.InvitationEditor.redo });

const history = () => document.querySelector<HTMLElement>('[data-feed-edit-history]');

// A text bar docked above the keyboard, its top 300px above the screen's bottom.
function dockBar(): HTMLElement {
    const bar = document.createElement('div');
    bar.dataset.docked = 'true';
    bar.getBoundingClientRect = () => ({ top: window.innerHeight - 300, height: 56 }) as DOMRect;
    document.body.append(bar);
    return bar;
}

afterEach(() => {
    cleanup();
    document.querySelectorAll('[data-docked]').forEach((bar) => bar.remove());
});

describe('FeedEditHistory', () => {
    it('floats on the page, outside the feed, and runs undo and redo', () => {
        const { onUndo, onRedo } = renderHistory();
        expect(document.querySelector('[data-feed-edit-history]')?.parentElement).toBe(document.body);
        fireEvent.click(undo());
        fireEvent.click(redo());
        expect(onUndo).toHaveBeenCalledTimes(1);
        expect(onRedo).toHaveBeenCalledTimes(1);
    });

    it('greys out what there is nothing to do for', () => {
        renderHistory({ canUndo: false });
        expect(undo()).toBeDisabled();
        expect(redo()).toBeEnabled();
    });

    it('greys out both while saving', () => {
        renderHistory({ disabled: true });
        expect(undo()).toBeDisabled();
        expect(redo()).toBeDisabled();
    });

    it('keeps its place above the tab bar while nothing covers the screen', () => {
        renderHistory();
        expect(history()?.style.bottom).toBe('');
    });

    it('floats just above the text bar docked over the keyboard while the host types (KAN-330)', async () => {
        renderHistory();
        const bar = dockBar();
        await waitFor(() => expect(history()?.style.bottom).toBe('312px'));
        bar.remove();
        await waitFor(() => expect(history()?.style.bottom).toBe(''));
    });
});
