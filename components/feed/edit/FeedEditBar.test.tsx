import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FeedEditBar, type FeedEditBarProps } from '@/components/feed/edit/FeedEditBar';
import en from '@/messages/en.json';

function renderBar(props: Partial<FeedEditBarProps> = {}) {
    const on = { onSettings: vi.fn(), onThemes: vi.fn(), onAdd: vi.fn(), onUndo: vi.fn(), onRedo: vi.fn() };
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedEditBar span={null} {...on} {...props} />
        </NextIntlClientProvider>,
    );
    return on;
}

const { sectionSettings, sections, undo, redo } = en.InvitationEditor;
const NAMES = [sectionSettings.open, en.FeedEditor.themes, sections.add, undo, redo];
const button = (name: string) => screen.getByRole('button', { name });

afterEach(() => {
    cleanup();
    document.querySelectorAll('[data-docked]').forEach((bar) => bar.remove());
});

describe('FeedEditBar', () => {
    it('holds settings, Themes, +, undo and redo, in that order, and each does its job', () => {
        const on = renderBar();
        expect(screen.getByRole('navigation', { name: en.FeedEditor.bar })).toBeTruthy();
        expect(screen.getAllByRole('button').map((item) => item.getAttribute('aria-label'))).toEqual(NAMES);
        for (const name of NAMES) fireEvent.click(button(name));
        for (const handler of Object.values(on)) expect(handler).toHaveBeenCalledTimes(1);
    });

    it('greys out what there is nothing to do for', () => {
        renderBar({ onSettings: null, onAdd: null, onUndo: null, onRedo: null });
        for (const name of [sectionSettings.open, sections.add, undo, redo]) expect(button(name)).toBeDisabled();
        expect(button(en.FeedEditor.themes)).toBeEnabled();
    });

    it('greys out everything while saving', () => {
        renderBar({ disabled: true });
        for (const name of NAMES) expect(button(name)).toBeDisabled();
    });

    it("has no Themes on an admin's theme", () => {
        renderBar({ onThemes: undefined });
        expect(screen.queryByRole('button', { name: en.FeedEditor.themes })).toBeNull();
    });

    it('sits on the feed column', () => {
        renderBar({ span: { left: 300, width: 672 } });
        expect(document.querySelector<HTMLElement>('[data-feed-edit-bar]')).toHaveStyle({ left: '300px', width: '672px' });
    });

    it('is away while the host types on a phone', async () => {
        renderBar();
        const bar = document.createElement('div');
        bar.dataset.docked = 'true';
        bar.getBoundingClientRect = () => ({ top: window.innerHeight - 300, height: 56 }) as DOMRect;
        document.body.append(bar);
        await waitFor(() => expect(screen.queryByRole('button', { name: undo })).toBeNull());
        bar.remove();
        await waitFor(() => expect(button(undo)).toBeTruthy());
    });
});
