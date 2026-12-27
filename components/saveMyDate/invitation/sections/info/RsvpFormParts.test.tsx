import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { RsvpForm } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { RSVP_HONEYPOT_FIELD } from '@/lib/invitation/rsvp';

// The names a designed invitation dresses the form by (lib/designs/contract.ts). Every other invitation has them too and
// looks the same: no style of its own asks for them.

const labels = INVITATION_LABELS.en;
const SESSIONS = [
    { id: 'ceremony', title: 'Ceremony', when: '18:00' },
    { id: 'party', title: 'Party', when: '20:30' },
];

afterEach(cleanup);

const parts = () => [...document.querySelectorAll('[data-part]')].map((one) => one.getAttribute('data-part'));
const named = (part: string) => [...document.querySelectorAll<HTMLElement>(`[data-part="${part}"]`)];
const chosen = () => named('choice').map((one) => one.hasAttribute('data-selected'));
const answer = (name: string) => screen.getByRole('radio', { name });

describe('the parts of the reply form', () => {
    it('are its words, its fields, its answers and its button', () => {
        render(<RsvpForm labels={labels} />);
        const field = ['label', 'field'];
        expect(parts()).toEqual([...field, ...field, ...field, 'label', 'choice', 'choice', ...field, ...field, ...field, 'button']);
        expect(named('field').map((one) => one.tagName)).toEqual(['INPUT', 'INPUT', 'INPUT', 'SELECT', 'SELECT', 'TEXTAREA']);
        // A design would show a guest the field only a bot fills.
        expect(document.querySelector(`[name="${RSVP_HONEYPOT_FIELD}"]`)!.hasAttribute('data-part')).toBe(false);
    });

    it('say which answer is chosen', () => {
        render(<RsvpForm labels={labels} />);
        expect(chosen()).toEqual([true, false]);
        fireEvent.click(answer(labels.rsvpNo));
        expect(chosen()).toEqual([false, true]);
        fireEvent.click(answer(labels.rsvpYes));
        expect(chosen()).toEqual([true, false]);
    });

    it('say it for each session, which starts with none', () => {
        render(<RsvpForm labels={labels} sessions={SESSIONS} />);
        const [, , ...ofSessions] = named('choice');
        expect(ofSessions).toHaveLength(4);
        expect(chosen().slice(2)).toEqual([false, false, false, false]);
        fireEvent.click(ofSessions[1]);
        fireEvent.click(ofSessions[2]);
        expect(chosen().slice(2)).toEqual([false, true, true, false]);
        fireEvent.click(ofSessions[0]);
        expect(chosen().slice(2)).toEqual([true, false, true, false]);
        // What is sent is what shows as chosen.
        const checked = ofSessions.map((one) => one.querySelector('input')!.checked);
        expect(checked).toEqual([true, false, true, false]);
        expect(named('label').map((one) => one.textContent)).toEqual(
            expect.arrayContaining([labels.rsvpSessionsTitle, 'Ceremony18:00', 'Party20:30']),
        );
    });

    it('start from the answers a guest gave before', () => {
        const sessionAnswers = [
            { sessionId: 'ceremony', attending: false },
            { sessionId: 'party', attending: true },
        ];
        render(
            <RsvpForm
                labels={labels}
                contact={false}
                sessions={SESSIONS}
                initial={{ attending: true, adultCount: 1, childCount: 0, notes: '', sessionAnswers }}
            />,
        );
        expect(chosen()).toEqual([true, false, false, true, true, false]);
    });

    it('are also what the form tells the guest, once it tells something', async () => {
        render(<RsvpForm labels={labels} contact={false} note="A note" />);
        expect(named('message').map((one) => one.textContent)).toEqual(['A note']);
        fireEvent.submit(document.querySelector('form')!);
        expect(await screen.findByText(labels.rsvpThanks)).toHaveAttribute('data-part', 'message');
        expect(parts()).toEqual(['message']);
        cleanup();

        render(<RsvpForm labels={labels} />);
        expect(named('message')).toEqual([]);
        fireEvent.submit(document.querySelector('form')!);
        expect(screen.getByRole('status')).toHaveTextContent(labels.rsvpNameMissing);
        expect(screen.getByRole('status')).toHaveAttribute('data-part', 'message');
    });
});
