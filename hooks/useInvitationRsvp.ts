'use client';

import { type SubmitEvent, useState } from 'react';

import type { InvitationLabels } from '@/lib/invitation/labels';
import { isRsvpYes, readRsvpForm, type RsvpFormProblem, type RsvpReply, type RsvpSender } from '@/lib/invitation/rsvp';

type RsvpStatus = { message: string; ok: boolean } | null;

const problemLabel: Record<RsvpFormProblem, keyof InvitationLabels> = {
    'name-missing': 'rsvpNameMissing',
    'phone-missing': 'rsvpPhoneMissing',
    'phone-invalid': 'rsvpPhoneInvalid',
    'sessions-missing': 'rsvpSessionsRequired',
};

// The page reloads to show that the invitation is gone. Its own function so tests can watch it.
export const rsvpPage = { reload: () => window.location.reload() };

type InvitationRsvpOptions = {
    // The sessions the form asks about, by id.
    sessionIds?: readonly string[];
    // The answer picked when the form opens.
    initialAttending?: boolean;
    // The form asks for a name and phone.
    contact?: boolean;
    // The form shows what guests see, and can't be sent.
    locked?: boolean;
    // Told once the reply is saved, and whether it was a yes.
    onSent?: (isYes: boolean, reply: RsvpReply) => void;
};

// The invitation's RSVP form: who is attending, and sending the reply.
export function useInvitationRsvp(send: RsvpSender | undefined, labels: InvitationLabels, options: InvitationRsvpOptions = {}) {
    const { sessionIds = [], initialAttending = true, contact = true, locked = false, onSent } = options;
    const [attending, setAttending] = useState(initialAttending);
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);
    const [status, setStatus] = useState<RsvpStatus>(null);

    async function submit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        if (locked) return;
        const result = readRsvpForm(new FormData(event.currentTarget), sessionIds, { contact });
        if ('problem' in result) {
            setStatus({ message: labels[problemLabel[result.problem]], ok: false });
            return;
        }

        setSending(true);
        setStatus({ message: labels.rsvpSending, ok: true });
        try {
            // Without a sender (the preview) nothing is saved, and the guest still sees the thanks.
            const outcome = send ? await send(result.reply) : ({ ok: true } as const);
            if (outcome.ok) {
                setSent(true);
                onSent?.(isRsvpYes(result.reply), result.reply);
            } else if ('reload' in outcome) rsvpPage.reload();
            else setStatus({ message: outcome.message, ok: false });
        } catch {
            setStatus({ message: labels.rsvpError, ok: false });
        } finally {
            setSending(false);
        }
    }

    const attend = () => setAttending(true);
    const decline = () => setAttending(false);

    return { attending, attend, decline, sending, sent, status, submit };
}
