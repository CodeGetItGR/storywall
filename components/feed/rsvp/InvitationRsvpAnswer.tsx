import { useTranslations } from 'next-intl';

import { RsvpThanks } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import type { InvitationLabels } from '@/lib/invitation/labels';
import type { RsvpSessionChoice } from '@/lib/invitation/rsvpSessions';
import type { RsvpAnswer } from '@/lib/invitationRsvp';

type InvitationRsvpAnswerProps = {
    labels: InvitationLabels;
    answer: RsvpAnswer;
    sessions: RsvpSessionChoice[];
    // Opens the form to change it; null where the guest can't.
    onChange: (() => void) | null;
};

// What the guest answered, under the thanks.
export function InvitationRsvpAnswer({ labels, answer, sessions, onChange }: InvitationRsvpAnswerProps) {
    const t = useTranslations('RsvpPrompt');
    const tCounts = useTranslations('RSVPPage');
    const counts = [
        tCounts('adultsCount', { count: answer.adultCount }),
        ...(answer.childCount > 0 ? [tCounts('childrenCount', { count: answer.childCount })] : []),
    ];
    const answered = sessions.flatMap((session) => {
        const given = answer.sessionAnswers.find((item) => item.sessionId === session.id);
        return given ? [{ ...session, attending: given.attending }] : [];
    });

    return (
        <>
            {/* Thanks */}
            <RsvpThanks label={labels.rsvpThanks} />

            {/* Answer */}
            <div data-part="message" className="feed-rsvp-answer">
                <p className="feed-rsvp-answer-line">{answer.attending ? labels.rsvpYes : labels.rsvpNo}</p>
                {answer.attending && <p>{counts.join(' · ')}</p>}
                {answer.attending && answered.length > 0 && (
                    <dl>
                        {answered.map((session) => (
                            <div key={session.id} className="contents">
                                <dt>{session.title}</dt>
                                <dd>{session.attending ? labels.rsvpSessionYes : labels.rsvpSessionNo}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </div>

            {/* Change */}
            {onChange && (
                <button type="button" data-part="button" className="theme-btn feed-rsvp-change" onClick={onChange}>
                    {t('changeAnswer')}
                </button>
            )}
        </>
    );
}
