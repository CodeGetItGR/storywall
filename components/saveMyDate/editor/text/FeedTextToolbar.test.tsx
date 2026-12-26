import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FeedTextToolbar } from '@/components/saveMyDate/editor/text/FeedTextToolbar';
import type { TextToolbarState } from '@/hooks/useTextToolbar';
import en from '@/messages/en.json';

beforeEach(() => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const toolbar = {
    size: 32,
    sizes: [24, 32, 40],
    color: '#333333',
    swatches: ['#333333'],
    bold: false,
    italic: false,
    setSize: vi.fn(),
    toggleBold: vi.fn(),
    toggleItalic: vi.fn(),
    pickColor: vi.fn(),
    add: vi.fn(),
    lock: null,
    lockHref: undefined,
    lockedRow: false,
} as unknown as TextToolbarState;

function renderToolbar(container?: HTMLElement, state: TextToolbarState = toolbar) {
    const on = { onDelete: vi.fn(), onPreset: vi.fn() };
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <FeedTextToolbar toolbar={state} anchor={null} canAdd presets={[]} text="Maria & Nikos" {...on} />
        </NextIntlClientProvider>,
        container ? { container } : undefined,
    );
    return on;
}

describe('FeedTextToolbar', () => {
    it('has +, Style, size, colour, bold, italic and delete, and no alignment, line spacing or font', () => {
        renderToolbar();
        const editor = en.InvitationEditor;
        for (const name of [editor.addText, en.FeedEditor.style, editor.textColor, editor.bold, editor.italic, editor.deleteText]) {
            expect(screen.getByRole('button', { name })).toBeTruthy();
        }
        expect(screen.getByRole('combobox', { name: editor.fontSize })).toBeTruthy();
        expect(screen.queryByRole('combobox', { name: editor.lineHeight })).toBeNull();
        expect(screen.queryByRole('button', { name: editor.alignLeft })).toBeNull();
    });

    it('offers words only for a list row: + and delete, no style controls', () => {
        renderToolbar(undefined, { ...toolbar, wordsOnly: true } as TextToolbarState);
        const editor = en.InvitationEditor;
        expect(screen.getByRole('button', { name: editor.addText })).toBeTruthy();
        expect(screen.getByRole('button', { name: editor.deleteText })).toBeTruthy();
        for (const name of [en.FeedEditor.style, editor.textColor, editor.bold, editor.italic]) {
            expect(screen.queryByRole('button', { name })).toBeNull();
        }
        expect(screen.queryByRole('combobox', { name: editor.fontSize })).toBeNull();
    });

    it("offers neither + nor delete on a schedule row, the event's, but both on an FAQ row", () => {
        const editor = en.InvitationEditor;
        renderToolbar(undefined, {
            ...toolbar,
            wordsOnly: true,
            lock: 'schedule',
            lockedRow: true,
            lockHref: '/events/e1/tools/schedule',
        } as TextToolbarState);
        expect(screen.queryByRole('button', { name: editor.addText })).toBeNull();
        expect(screen.queryByRole('button', { name: editor.deleteText })).toBeNull();
        expect(screen.getByRole('link', { name: editor.eventLock.schedule })).toBeTruthy();
        cleanup();
        renderToolbar(undefined, { ...toolbar, wordsOnly: true } as TextToolbarState);
        expect(screen.getByRole('button', { name: editor.addText })).toBeTruthy();
        expect(screen.getByRole('button', { name: editor.deleteText })).toBeTruthy();
    });

    it('offers no link in the + menu: the "+" between sections adds it (KAN-337)', async () => {
        renderToolbar();
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.addText }));
        await screen.findByText(en.InvitationEditor.addParagraph);
        expect(screen.queryByText(en.InvitationEditor.sectionSettings.link)).toBeNull();
    });

    it('colours only this text: the colour picker offers no other scope', async () => {
        renderToolbar();
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.textColor }));
        await screen.findByRole('button', { name: en.InvitationEditor.moreColors });
        expect(screen.queryByText(en.InvitationEditor.thisSection)).toBeNull();
    });

    // The desktop shell's <main> has a transform, which makes it the box a fixed toolbar is placed in.
    it('sits on the page itself, not inside the transformed page area, so it lines up with the text', () => {
        const main = document.body.appendChild(document.createElement('main'));
        main.style.transform = 'translate3d(0, 0, 0)';
        renderToolbar(main);
        const bar = screen.getByRole('toolbar');
        expect(main.contains(bar)).toBe(false);
        expect(bar.parentElement).toBe(document.body);
        main.remove();
    });
});
