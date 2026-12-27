import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { CalendarPart } from '@/components/designs/parts/CalendarPart';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});
const START = '2027-05-09T20:00:00+03:00';
const draw = (startAt = START, lang: 'el' | 'en' = 'el') =>
    render(<CalendarPart startAt={startAt} title="Ευάγγελος" labels={INVITATION_LABELS[lang]} />);

it('leads to three calendars, each in a new tab, with the event’s name and the moment it starts', () => {
    draw();
    const links = within(screen.getByRole('group', { name: 'Προσθήκη στο ημερολόγιο' })).getAllByRole<HTMLAnchorElement>('link');
    expect(links.map(({ textContent, host }) => [textContent, host])).toEqual([
        ['Google Calendar', 'calendar.google.com'],
        ['Outlook Calendar', 'outlook.live.com'],
        ['Yahoo Calendar', 'calendar.yahoo.com'],
    ]);
    expect(links.every(({ target, rel }) => target === '_blank' && rel.includes('noopener'))).toBe(true);
    expect(new URL(links[0].href).searchParams.get('text')).toBe('Ευάγγελος');
    // Eight in the evening in Athens, wherever the guest is.
    expect(links.every(({ href }) => /20270509T170000Z|2027-05-09T17%3A00%3A00Z/.test(href))).toBe(true);
});

it('gives Apple’s a file with the same moment', async () => {
    const create = vi.fn((file: Blob) => `blob:${file.type}`);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() }));
    draw();
    fireEvent.click(screen.getByRole('button', { name: 'Apple Calendar' }));
    const [[file]] = create.mock.calls;
    expect(file.type).toBe('text/calendar');
    expect(await file.text()).toContain('DTSTART:20270509T170000Z');
});

it('is made of parts a design can dress', () => {
    draw(START, 'en');
    expect([...document.querySelectorAll('[data-part]')].map((one) => [one.getAttribute('data-part'), one.textContent])).toEqual([
        ['label', 'Add to calendar'],
        ['button', 'Google Calendar'],
        ['button', 'Outlook Calendar'],
        ['button', 'Yahoo Calendar'],
        ['button', 'Apple Calendar'],
    ]);
});

it('draws nothing for a day no calendar can read', () => {
    expect(draw('soon').container.childElementCount).toBe(0);
});
