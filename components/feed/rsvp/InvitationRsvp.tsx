import '@/components/saveMyDate/invitation/invitation.css';
import './invitationRsvp.css';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { PartFrame } from '@/components/designs/parts/PartFrame';
import { useDesignedReply } from '@/hooks/useDesignedReply';

type InvitationRsvpProps = {
    // «Απαντήστε έως…», where it still says something: null without a date or once the guest can't reply any more.
    deadline: string | null;
    children: ReactNode;
};

// The invitation's RSVP section: its name, the reply-by date and what the viewer sees under them, in the theme's look.
export function InvitationRsvp({ deadline, children }: InvitationRsvpProps) {
    const t = useTranslations('InvitationEditor');
    const designed = useDesignedReply();

    // A design made of files has the section's name itself, and dresses the rest by its data-part names (RsvpPart).
    if (designed) {
        const { reply } = designed;
        return (
            <PartFrame>
                <div ref={reply} data-part="form">
                    {deadline && (
                        <p data-part="message" className="dz_message dz_deadline">
                            {deadline}
                        </p>
                    )}
                    {children}
                </div>
            </PartFrame>
        );
    }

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
