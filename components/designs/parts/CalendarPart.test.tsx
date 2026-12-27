import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { CalendarPart } from '@/components/designs/parts/CalendarPart';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});
const draw = (iso = '2027-05-09T20:00', lang: 'el' | 'en' = 'el') =>
    render(<CalendarPart iso={iso} title="Ευάγγελος" labels={INVITATION_LABELS[lang]} />);

it('leads to three calendars, each in a new tab, with the event’s name and hour', () => {
    draw();
    const links = within(screen.getByRole('group', { name: 'Προσθήκη στο ημερολόγιο' })).getAllByRole<HTMLAnchorElement>('link');
    expect(links.map(({ textContent, host }) => [textContent, host])).toEqual([
        ['Google Calendar', 'calendar.google.com'],
        ['Outlook Calendar', 'outlook.live.com'],
        ['Yahoo Calendar', 'calendar.yahoo.com'],
    ]);
    expect(links.every(({ target, rel }) => target === '_blank' && rel.includes('noopener'))).toBe(true);
    expect(new URL(links[0].href).searchParams.get('text')).toBe('Ευάγγελος');
    expect(links[0].href).toContain('20270509T200000');
});

it('gives Apple’s a file', () => {
    const create = vi.fn((file: Blob) => `blob:${file.type}`);
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() }));
    draw();
    fireEvent.click(screen.getByRole('button', { name: 'Apple Calendar' }));
    expect(create.mock.calls[0][0].type).toBe('text/calendar');
});

it('is made of parts a design can dress', () => {
    draw('2027-05-09T20:00', 'en');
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
