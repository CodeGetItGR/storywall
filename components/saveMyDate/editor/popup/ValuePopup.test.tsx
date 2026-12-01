import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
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

function renderPopup(onClose = vi.fn(), field = <input aria-label="Phone" onBlur={noop} />) {
    const anchor = document.createElement('button');
    document.body.append(anchor);
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <ValuePopup anchor={anchor} onClose={onClose}>
                {field}
            </ValuePopup>
        </NextIntlClientProvider>,
    );
    return onClose;
}

describe('ValuePopup (KAN-326)', () => {
    it('shows the field and Done, and closes on Done', () => {
        const onClose = renderPopup();
        expect(screen.getByLabelText('Phone')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('saves by leaving the field before it closes', () => {
        const onBlur = vi.fn();
        const onClose = renderPopup(vi.fn(), <input aria-label="Phone" onBlur={onBlur} />);
        screen.getByLabelText('Phone').focus();
        fireEvent.keyDown(screen.getByLabelText('Phone'), { key: 'Enter' });
        expect(onBlur).toHaveBeenCalledOnce();
        expect(onClose).toHaveBeenCalledOnce();
    });

    it('closes on Escape and on a tap outside', () => {
        const onClose = renderPopup();
        fireEvent.keyDown(screen.getByLabelText('Phone'), { key: 'Escape' });
        fireEvent.pointerDown(document.body);
        expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('stays open while the field refuses what was typed', () => {
        const onClose = renderPopup(vi.fn(), <input aria-label="Phone" aria-invalid="true" />);
        fireEvent.click(screen.getByRole('button', { name: en.InvitationEditor.sectionSettings.done }));
        expect(onClose).not.toHaveBeenCalled();
    });
});
