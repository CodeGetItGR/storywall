import { useTranslations } from 'next-intl';

import { AppLink } from '@/components/ui/AppLink';
import type { FeedScheduleRsvpLink } from '@/hooks/useFeedScheduleRsvp';

type SessionReplyPartProps = FeedScheduleRsvpLink & {
    // The RSVP tool's name, until the guest has answered.
    label: string;
    // Whose reply it is. Only read aloud: the buttons of a schedule all look the same.
    session: string;
};

// The reply to one session: what the guest answered, or the way to answer. Either opens the form there.
export function SessionReplyPart({ answer, href, label, session }: SessionReplyPartProps) {
    const t = useTranslations('FeedSections.schedule');
    const shown = answer === null ? label : t(answer);
    return (
        <AppLink href={href} aria-label={`${shown}, ${session}`} data-part="button" className="dz_button">
            {shown}
        </AppLink>
    );
}
