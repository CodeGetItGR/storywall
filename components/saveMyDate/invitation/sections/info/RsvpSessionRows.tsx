import { type ChangeEvent, useCallback, useState } from 'react';

import type { InvitationLabels } from '@/lib/invitation/labels';
import { type RsvpSessionAnswer, rsvpSessionField } from '@/lib/invitation/rsvp';
import type { RsvpSessionChoice } from '@/lib/invitation/rsvpSessions';

type RsvpSessionRowsProps = {
    id: string;
    labels: InvitationLabels;
    sessions: RsvpSessionChoice[];
    // The answers the guest gave before.
    answers?: readonly RsvpSessionAnswer[];
};

// A yes or no for each session with RSVP turned on (KAN-298), as the signed-in RSVP page asks.
export function RsvpSessionRows({ id, labels, sessions, answers }: RsvpSessionRowsProps) {
    const answered = (sessionId: string) => answers?.find((answer) => answer.sessionId === sessionId)?.attending;
    // What was picked since. The inputs keep it by themselves: this only names the chosen one for a design.
    const [picked, setPicked] = useState<Record<string, string>>({});
    const pick = useCallback(({ currentTarget: { name, value } }: ChangeEvent<HTMLInputElement>) => {
        setPicked((all) => ({ ...all, [name]: value }));
    }, []);
    const chosen = (sessionId: string, attending: boolean) => {
        const since = picked[rsvpSessionField(sessionId)];
        return (since ? since === 'yes' : answered(sessionId)) === attending ? '' : undefined;
    };

    return (
        <div className="rsvp-sessions">
            {/* Heading */}
            <p data-part="label" className="rsvp-sessions-title" id={`${id}-sessions`}>
                {labels.rsvpSessionsTitle}
            </p>
            <p className="rsvp-sessions-hint">{labels.rsvpSessionsRequired}</p>

            {/* Rows */}
            {sessions.map((session) => (
                <div key={session.id} className="rsvp-session" role="radiogroup" aria-labelledby={`${id}-session-${session.id}`}>
                    <div data-part="label" className="rsvp-session-name" id={`${id}-session-${session.id}`}>
                        <span>{session.title}</span>
                        {session.when && <span className="rsvp-session-when">{session.when}</span>}
                    </div>
                    <label data-part="choice" data-selected={chosen(session.id, true)} className="rsvp-session-answer">
                        <input
                            type="radio"
                            name={rsvpSessionField(session.id)}
                            value="yes"
                            defaultChecked={answered(session.id) === true}
                            onChange={pick}
                        />
                        <span>{labels.rsvpSessionYes}</span>
                    </label>
                    <label data-part="choice" data-selected={chosen(session.id, false)} className="rsvp-session-answer">
                        <input
                            type="radio"
                            name={rsvpSessionField(session.id)}
                            value="no"
                            defaultChecked={answered(session.id) === false}
                            onChange={pick}
                        />
                        <span>{labels.rsvpSessionNo}</span>
                    </label>
                </div>
            ))}
        </div>
    );
}
