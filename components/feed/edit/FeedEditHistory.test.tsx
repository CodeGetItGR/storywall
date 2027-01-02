import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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
    // The host is typing on a phone.
    beforeEach(() => void dockBar());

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

    it('is away while nothing covers the screen: the editing bar has undo and redo', async () => {
        const bar = document.querySelector('[data-docked]') as HTMLElement;
        renderHistory();
        expect(history()?.style.bottom).toBe('312px');
        bar.remove();
        await waitFor(() => expect(history()).toBeNull());
    });
});
