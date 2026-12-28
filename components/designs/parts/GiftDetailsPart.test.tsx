import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { GiftDetailsPart } from '@/components/designs/parts/GiftDetailsPart';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

// Zeros: nobody's account.
const IBAN = 'GR00 0000 0000 0000 0000 0000 000';
const writeText = vi.fn(async () => {});

beforeEach(() => {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
    writeText.mockClear();
    Object.assign(navigator, { clipboard: { writeText } });
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const draw = (more: Partial<Parameters<typeof GiftDetailsPart>[0]> = {}, lang: 'el' | 'en' = 'el') =>
    render(<GiftDetailsPart holder="Σταύρος και Σέβη" bank="Τράπεζα" iban={IBAN} labels={INVITATION_LABELS[lang]} {...more} />);
const parts = () => [...document.querySelectorAll('[data-part]')].map((one) => [one.getAttribute('data-part'), one.textContent]);

it('is made of parts a design can dress: who, which bank, the number and a button that copies it', () => {
    draw();
    expect(parts()).toEqual([
        ['message', 'Σταύρος και Σέβη'],
        ['message', 'Τράπεζα'],
        ['message', IBAN],
        ['button', 'Αντιγραφή'],
    ]);
});

it('copies the number and says so', async () => {
    draw();
    const button = screen.getByRole('button', { name: 'Αντιγραφή' });
    expect(screen.getByRole('status').textContent).toBe('');
    fireEvent.click(button);
    expect(await within(button).findByText('Αντιγράφηκε ✓')).toBeTruthy();
    // Aloud once: a button that has the focus and changes its name would be read a second time.
    expect(screen.getByRole('status').textContent).toBe('Αντιγράφηκε ✓');
    expect(button).toHaveAccessibleName('Αντιγραφή');
    expect(writeText).toHaveBeenCalledExactlyOnceWith(IBAN);
});

// Some browsers refuse, such as one inside another app, and some have no clipboard at all. The phone's own Copy is then one
// tap away, and nothing says it was copied.
it.each([
    ['refuses', { writeText: () => Promise.reject(new Error('refused')) }],
    ['has none', undefined],
])('selects the number when the browser %s', async (_, clipboard) => {
    Object.assign(navigator, { clipboard });
    draw();
    fireEvent.click(screen.getByRole('button', { name: 'Αντιγραφή' }));
    await waitFor(() => expect(getSelection()?.toString()).toBe(IBAN));
    expect(screen.getByRole('button').textContent).toBe('Αντιγραφή');
    expect(screen.getByRole('status').textContent).toBe('');
});

it('says it in the guest’s language', async () => {
    draw({}, 'en');
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Copied ✓'));
});

it('writes a number in fours, however the host typed it', () => {
    draw({ iban: 'GR0000000000000000000000000' });
    expect(parts()[2]).toEqual(['message', IBAN]);
});

it('leaves out what the host didn’t write', () => {
    draw({ holder: ' ', bank: '' });
    expect(parts().map(([, text]) => text)).toEqual([IBAN, 'Αντιγραφή']);
});
