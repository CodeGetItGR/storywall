'use client';

import { useTranslations } from 'next-intl';

import { AppLink } from '@/components/ui/AppLink';
import type { EventFieldLink } from '@/lib/invitation/eventData';
import type { EventFieldSource } from '@/lib/invitation/eventLinks';
import { cn } from '@/lib/utils';

type EventLockNoteProps = {
    source: EventFieldSource;
    // Where the host changes it: a page of the event, or its sheet in place for a visitor, who has no event yet. Without one
    // only the note shows.
    href: EventFieldLink | undefined;
    className?: string;
};

const LINK = 'font-semibold text-(--smd-editor-text) underline underline-offset-2 hover:opacity-80';

// A value the invitation takes from its event (KAN-84): the host changes it on the event, through the link. Someone trying
// a design gave it themselves, and changes it in place.
export function EventLockNote({ source, href, className }: EventLockNoteProps) {
    const t = useTranslations('InvitationEditor.eventLock');
    const isVisitor = typeof href === 'function';

    return (
        <p className={cn('text-[12px] leading-snug text-(--smd-editor-muted)', className)}>
            {/* Note */}
            {t(isVisitor ? 'visitorNote' : 'note')}

            {/* Link */}
            {href && (
                <>
                    {' '}
                    {isVisitor ? (
                        <button type="button" onClick={href} className={LINK}>
                            {t('change')}
                        </button>
                    ) : (
                        <AppLink href={href} className={LINK}>
                            {t(source)}
                        </AppLink>
                    )}
                </>
            )}
        </p>
    );
}
