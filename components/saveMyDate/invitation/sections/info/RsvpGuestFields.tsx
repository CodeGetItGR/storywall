import type { CSSProperties } from 'react';

import type { InvitationLabels } from '@/lib/invitation/labels';
import { RSVP_HONEYPOT_FIELD, RSVP_MAX_NAME } from '@/lib/invitation/rsvp';

// What a guest without an account is asked for on an invitation: the RSVP form's fields, also used by Boy or Girl?.

type RsvpNameFieldProps = { id: string; labels: InvitationLabels; defaultValue?: string; autoFocus?: boolean };

export function RsvpNameField({ id, labels, defaultValue, autoFocus }: RsvpNameFieldProps) {
    return (
        <div>
            <label htmlFor={`${id}-name`}>{labels.rsvpName}</label>
            <input
                id={`${id}-name`}
                name="guestName"
                required
                maxLength={RSVP_MAX_NAME}
                placeholder={labels.rsvpPlaceholder}
                defaultValue={defaultValue}
                autoFocus={autoFocus}
            />
        </div>
    );
}

const HONEYPOT_STYLE: CSSProperties = { position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' };

// Off-screen and hidden from screen readers, so only a bot fills it.
export function RsvpHoneypot() {
    return (
        <div aria-hidden="true" style={HONEYPOT_STYLE}>
            <input name={RSVP_HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </div>
    );
}
