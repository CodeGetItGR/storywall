import '@/components/saveMyDate/invitation/invitation.css';
import './invitationRsvp.css';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

type InvitationRsvpProps = {
    // «Απαντήστε έως…», where it still says something: null without a date or once the guest can't reply any more.
    deadline: string | null;
    children: ReactNode;
};

// The invitation's RSVP section: its name, the reply-by date and what the viewer sees under them, in the theme's look.
export function InvitationRsvp({ deadline, children }: InvitationRsvpProps) {
    const t = useTranslations('InvitationEditor');

    return (
        <div className="smd-invitation feed-rsvp">
            {/* Heading */}
            <h2 className="feed-rsvp-title">{t('sectionNames.feedRsvp')}</h2>
            {deadline && <p className="feed-rsvp-deadline">{deadline}</p>}

            {/* Form, answer or closed line */}
            <div className="feed-rsvp-body">{children}</div>
        </div>
    );
}
