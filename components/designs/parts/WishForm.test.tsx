import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, expect, it, vi } from 'vitest';

import { WishForm } from '@/components/designs/parts/WishForm';
import en from '@/messages/en.json';

afterEach(cleanup);

const WORDS = { field: 'Your message', placeholder: 'Write your wish…', send: 'Add message', sent: 'On its way' };
const draw = (onSend: (message: string) => Promise<void> = async () => {}, maxLength = 2000) =>
    render(
        <NextIntlClientProvider locale="en" messages={en}>
            <WishForm words={WORDS} maxLength={maxLength} onSend={onSend} />
        </NextIntlClientProvider>,
    );
const field = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: WORDS.field });
const button = () => screen.getByRole<HTMLButtonElement>('button', { name: WORDS.send });
const write = (value: string) => fireEvent.change(field(), { target: { value } });
const send = () => act(async () => void fireEvent.click(button()));
const parts = () => [...document.querySelectorAll('[data-part]')].map((one) => one.getAttribute('data-part'));

it('is made of parts a design can dress, and no box waits empty for a note', () => {
    draw();
    expect(parts()).toEqual(['form', 'label', 'field', 'button']);
    expect(field().placeholder).toBe(WORDS.placeholder);
    expect(field().maxLength).toBe(2000);
});

it('is empty after a wish is sent, and reads the note out', async () => {
    draw();
    // A reader hears only of what changes in a place that was there before.
    const note = screen.getByRole('status');
    write('Hello');
    await send();
    expect(field().value).toBe('');
    expect(note).toHaveTextContent(WORDS.sent);
    expect(parts()).toEqual(['form', 'label', 'field', 'button', 'message']);
});

it('turns its button off on the way, without taking the keyboard’s focus from it', async () => {
    let arrive = () => {};
    draw(() => new Promise((resolve) => (arrive = resolve)));
    write('Hello');
    button().focus();
    await send();
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(button());
    await act(async () => arrive());
    expect(button().getAttribute('aria-disabled')).toBe('false');
});

it('keeps the text when it can’t be sent, and says so in the app’s own words', async () => {
    draw(async () => {
        throw new Error('offline');
    });
    write('Hello');
    await send();
    expect(field().value).toBe('Hello');
    expect(screen.getByRole('alert')).toHaveTextContent(en.ApiErrors.generic);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
});

it('goes to the field when there is nothing to send', async () => {
    const onSend = vi.fn(async () => {});
    draw(onSend);
    write('  ');
    await send();
    expect(onSend).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field());
});

// A phone whose keyboard stayed open would hide where the wish goes.
it('leaves the field once a wish is sent', async () => {
    draw();
    field().focus();
    write('Hello');
    await send();
    expect(document.activeElement).not.toBe(field());
});
