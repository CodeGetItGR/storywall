import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

afterEach(cleanup);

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
});
