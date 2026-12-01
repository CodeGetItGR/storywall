import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ValuePopup } from '@/components/saveMyDate/editor/popup/ValuePopup';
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

const noop = () => undefined;

function renderPopup(onClose = vi.fn(), field: ReactNode = <input aria-label="Phone" onBlur={noop} />, onParentKeyDown = vi.fn()) {
    const anchor = document.createElement('button');
    document.body.append(anchor);
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <div onKeyDown={onParentKeyDown}>
                <ValuePopup anchor={anchor} label="Phone link" onClose={onClose}>
                    {field}
                </ValuePopup>
            </div>
        </NextIntlClientProvider>,
    );
    return { onClose, anchor };
}

function tapOutside(dx = 0, dy = 0) {
    fireEvent.pointerDown(document.body, { pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerUp(document.body, { pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
}

describe('ValuePopup (KAN-326)', () => {
    it('shows the field and Done, and closes on Done', () => {
        const { onClose } = renderPopup();
        expect(screen.getByLabelText('Phone')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('is named after its link', () => {
        renderPopup();
        expect(screen.getByRole('dialog', { name: 'Phone link' })).toBeInTheDocument();
    });

    it('saves by leaving the field before it closes', () => {
        const onBlur = vi.fn();
        const { onClose } = renderPopup(vi.fn(), <input aria-label="Phone" onBlur={onBlur} />);
        screen.getByLabelText('Phone').focus();
        fireEvent.keyDown(screen.getByLabelText('Phone'), { key: 'Enter' });
        expect(onBlur).toHaveBeenCalledOnce();
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('waits for the end of a typed word before Enter closes it', () => {
        const { onClose } = renderPopup();
        fireEvent.keyDown(screen.getByLabelText('Phone'), { key: 'Enter', isComposing: true });
        expect(onClose).not.toHaveBeenCalled();
    });

    it('closes on Escape and gives focus back to its control, without reaching the page', () => {
        const onParentKeyDown = vi.fn();
        const { onClose, anchor } = renderPopup(vi.fn(), undefined, onParentKeyDown);
        fireEvent.keyDown(screen.getByLabelText('Phone'), { key: 'Escape' });
        expect(onClose).toHaveBeenCalledOnce();
        expect(anchor).toHaveFocus();
        expect(onParentKeyDown).not.toHaveBeenCalled();
    });

    it('saves what was typed on a tap outside and closes, leaving focus alone', () => {
        const onBlur = vi.fn();
        const { onClose, anchor } = renderPopup(vi.fn(), <input aria-label="Phone" onBlur={onBlur} />);
        const field = screen.getByLabelText('Phone');
        fireEvent.change(field, { target: { value: '6900000000' } });
        expect(field).toHaveFocus();
        tapOutside();
        expect(onBlur).toHaveBeenCalledOnce();
        expect(onClose).toHaveBeenCalledOnce();
        expect(anchor).not.toHaveFocus();
    });

    it('stays open while the page scrolls', () => {
        const { onClose } = renderPopup();
        tapOutside(0, 60);
        expect(onClose).not.toHaveBeenCalled();
    });

    it('stays open while the field refuses what was typed', () => {
        const { onClose } = renderPopup(vi.fn(), <input aria-label="Phone" aria-invalid="true" />);
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
        tapOutside();
        expect(onClose).not.toHaveBeenCalled();
    });
});
