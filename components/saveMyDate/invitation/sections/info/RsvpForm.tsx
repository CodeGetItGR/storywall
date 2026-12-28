'use client';

import { type CSSProperties, useId } from 'react';

import { RsvpSessionRows } from '@/components/saveMyDate/invitation/sections/info/RsvpSessionRows';
import { useInvitationRsvp } from '@/hooks/useInvitationRsvp';
import type { InvitationLabels } from '@/lib/invitation/labels';
import {
    RSVP_DEFAULT_ADULTS,
    RSVP_DEFAULT_CHILDREN,
    RSVP_HONEYPOT_FIELD,
    RSVP_MAX_ADULTS,
    RSVP_MAX_CHILDREN,
    RSVP_MAX_EMAIL,
    RSVP_MAX_NAME,
    RSVP_MAX_NOTES,
    RSVP_MAX_PHONE,
    rsvpCountOptions,
    type RsvpFormValues,
    type RsvpReply,
    type RsvpSender,
} from '@/lib/invitation/rsvp';
import type { RsvpSessionChoice } from '@/lib/invitation/rsvpSessions';

type RsvpFormProps = {
    labels: InvitationLabels;
    send?: RsvpSender;
    // The sessions with RSVP turned on, asked about while the guest is attending.
    sessions?: RsvpSessionChoice[];
    // The answer picked when the form opens.
    initialAttending?: boolean;
    // The answer a guest changes: the form starts from it.
    initial?: RsvpFormValues;
    // Name, phone and email. A signed-in guest isn't asked for them.
    contact?: boolean;
    // Shown as guests see it, but it can't be sent; note says why, under the button.
    locked?: boolean;
    note?: string;
    // The way out of changing an answer.
    cancel?: { label: string; onCancel: () => void };
    onSent?: (isYes: boolean, reply: RsvpReply) => void;
};

const NO_SESSIONS: RsvpSessionChoice[] = [];

const HONEYPOT_STYLE: CSSProperties = { position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' };

export function RsvpForm({
    labels,
    send,
    sessions = NO_SESSIONS,
    initialAttending,
    initial,
    contact = true,
    locked = false,
    note,
    cancel,
    onSent,
}: RsvpFormProps) {
    const id = useId();
    const { attending, attend, decline, sending, sent, status, submit } = useInvitationRsvp(send, labels, {
        sessionIds: sessions.map((session) => session.id),
        initialAttending: initial?.attending ?? initialAttending,
        contact,
        locked,
        onSent,
    });

    if (sent) return <RsvpThanks label={labels.rsvpThanks} />;

    return (
        <form className="rsvp-form" onSubmit={submit}>
            {/* Contact */}
            {contact && <RsvpContactFields id={id} labels={labels} />}
            {/* Attendance */}
            <div>
                <label data-part="label" id={`${id}-attend`}>
                    {labels.rsvpAttend}
                </label>
                <div className="rsvp-options" role="radiogroup" aria-labelledby={`${id}-attend`}>
                    <label data-part="choice" data-selected={attending ? '' : undefined} className="rsvp-option">
                        <input type="radio" name="attendance" value="both" checked={attending} onChange={attend} />
                        <span>{labels.rsvpYes}</span>
                    </label>
                    <label data-part="choice" data-selected={attending ? undefined : ''} className="rsvp-option">
                        <input type="radio" name="attendance" value="declined" checked={!attending} onChange={decline} />
                        <span>{labels.rsvpNo}</span>
                    </label>
                </div>
            </div>
            {/* Sessions */}
            {sessions.length > 0 && (
                <div style={attending ? undefined : { display: 'none' }}>
                    <RsvpSessionRows id={id} labels={labels} sessions={sessions} answers={initial?.sessionAnswers} />
                </div>
            )}
            {/* Guests */}
            <div className="rsvp-counts" style={attending ? undefined : { display: 'none' }}>
                <div>
                    <label data-part="label" htmlFor={`${id}-adults`}>
                        {labels.rsvpAdults}
                    </label>
                    <select data-part="field" id={`${id}-adults`} name="adultCount" defaultValue={initial?.adultCount ?? RSVP_DEFAULT_ADULTS}>
                        {rsvpCountOptions(1, RSVP_MAX_ADULTS).map((count) => (
                            <option key={count} value={count}>
                                {count}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label data-part="label" htmlFor={`${id}-children`}>
                        {labels.rsvpChildren}
                    </label>
                    <select data-part="field" id={`${id}-children`} name="childCount" defaultValue={initial?.childCount ?? RSVP_DEFAULT_CHILDREN}>
                        {rsvpCountOptions(0, RSVP_MAX_CHILDREN).map((count) => (
                            <option key={count} value={count}>
                                {count}
                            </option>
                        ))}
                    </select>
                </div>
            </div>
            {/* Notes */}
            <div>
                <label data-part="label" htmlFor={`${id}-note`}>
                    {labels.rsvpNotes}
                </label>
                <textarea
                    data-part="field"
                    id={`${id}-note`}
                    name="notes"
                    maxLength={RSVP_MAX_NOTES}
                    placeholder={labels.rsvpPlaceholder}
                    defaultValue={initial?.notes}
                />
            </div>
            {/* Honeypot: off-screen and hidden from screen readers, so only a bot fills it */}
            {contact && (
                <div aria-hidden="true" style={HONEYPOT_STYLE}>
                    <input name={RSVP_HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
                </div>
            )}
            {/* Submit */}
            <button data-part="button" className="theme-btn rsvp-btn" type="submit" disabled={sending || locked}>
                {labels.rsvpSubmit}
            </button>
            {note && (
                <p data-part="message" className="rsvp-note">
                    {note}
                </p>
            )}
            {cancel && (
                <button data-part="link" className="rsvp-cancel" type="button" onClick={cancel.onCancel} disabled={sending}>
                    {cancel.label}
                </button>
            )}
            <div
                data-part={status ? 'message' : undefined}
                className={['rsvp-status', status && (status.ok ? 'ok' : 'error')].filter(Boolean).join(' ')}
                role="status"
            >
                {status?.message}
            </div>
        </form>
    );
}

// Who is replying, for a guest without an account.
function RsvpContactFields({ id, labels }: { id: string; labels: InvitationLabels }) {
    return (
        <>
            {/* Name */}
            <div>
                <label data-part="label" htmlFor={`${id}-name`}>
                    {labels.rsvpName}
                </label>
                <input data-part="field" id={`${id}-name`} name="guestName" required maxLength={RSVP_MAX_NAME} placeholder={labels.rsvpPlaceholder} />
            </div>
            {/* Phone */}
            <div>
                <label data-part="label" htmlFor={`${id}-phone`}>
                    {labels.rsvpPhone}
                </label>
                <input
                    data-part="field"
                    id={`${id}-phone`}
                    name="phone"
                    type="tel"
                    required
                    maxLength={RSVP_MAX_PHONE}
                    placeholder={labels.rsvpPlaceholder}
                />
            </div>
            {/* Email */}
            <div>
                <label data-part="label" htmlFor={`${id}-email`}>
                    {labels.rsvpEmail}
                </label>
                <input
                    data-part="field"
                    id={`${id}-email`}
                    name="email"
                    type="email"
                    maxLength={RSVP_MAX_EMAIL}
                    placeholder={labels.rsvpPlaceholder}
                />
            </div>
        </>
    );
}

// The thanks once the reply is saved: an envelope in the invitation's colour above the line.
// One image named by the line, so a screen reader says it once.
export function RsvpThanks({ label }: { label: string }) {
    return (
        <div className="rsvp-thanks" role="img" aria-label={label}>
            {/* Envelope */}
            <svg className="rsvp-thanks-art" viewBox="0 0 170 130" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle className="rsvp-thanks-glow" cx="85" cy="70" r="56" />
                <rect className="rsvp-thanks-line" x="45" y="48" width="80" height="54" rx="6" fill="#fff" />
                <path className="rsvp-thanks-line" d="M45 52l40 28 40-28" />
                <path className="rsvp-thanks-line rsvp-thanks-heart" d="M85 72c-6-7-15-2-11 5l11 10 11-10c4-7-5-12-11-5z" />
                <path className="rsvp-thanks-line" d="M30 30l4 4M34 30l-4 4M140 26v8M136 30h8M146 92l3 3M149 92l-3 3M22 84h6" />
            </svg>
            {/* Line */}
            <p data-part="message" className="rsvp-thanks-text">
                {label}
            </p>
        </div>
    );
}
