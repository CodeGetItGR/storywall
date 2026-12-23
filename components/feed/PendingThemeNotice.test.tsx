import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PendingThemeNotice } from '@/components/feed/PendingThemeNotice';
import en from '@/messages/en.json';

afterEach(cleanup);

function setup(canPick = true) {
    const onPick = vi.fn();
    const onDismiss = vi.fn();
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <PendingThemeNotice onPick={canPick ? onPick : undefined} onDismiss={onDismiss} />
        </NextIntlClientProvider>,
    );
    return { onPick, onDismiss };
}

describe('PendingThemeNotice', () => {
    it('says the theme was not applied, and Pick theme picks another', () => {
        const { onPick } = setup();
        expect(screen.getByText("The theme wasn't applied.")).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Pick theme' }));
        expect(onPick).toHaveBeenCalledTimes(1);
    });

    it('offers no Pick theme where the invitation can not be edited', () => {
        setup(false);
        expect(screen.queryByRole('button', { name: 'Pick theme' })).toBeNull();
    });

    it('closes with Close', () => {
        const { onPick, onDismiss } = setup();
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onDismiss).toHaveBeenCalledTimes(1);
        expect(onPick).not.toHaveBeenCalled();
    });
});
