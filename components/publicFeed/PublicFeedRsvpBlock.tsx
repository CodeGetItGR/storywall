'use client';

import '@/components/saveMyDate/invitation/invitation.css';

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';

import { LazyPublicInvitationRsvp } from '@/components/feed/rsvp/LazyInvitationRsvp';
import { RsvpPrompt } from '@/components/feed/RsvpPrompt';
import { RsvpForm } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import { Modal } from '@/components/ui/modal';
import type { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';
import type { EventDetailResponseDto } from '@/lib/api/types';

type PublicFeedRsvpBlockProps = {
    event: EventDetailResponseDto;
    rsvp: ReturnType<typeof usePublicFeedRsvp>;
};

// The form's own stylesheet reads the invitation's colours; on the feed it takes the app's.
const FORM_STYLE = { '--primary': 'var(--color-primary)', '--btn-text': '#fff', background: 'transparent' } as CSSProperties;

// The signed-out page's RSVP block (feedRsvp, KAN-246): the form in the page on an invitation; without Save my date, the
// member's strip, then the invitation's form in a sheet.
export function PublicFeedRsvpBlock({ event, rsvp }: PublicFeedRsvpBlockProps) {
    if (rsvp.view === 'strip') return <PublicRsvpStrip eventId={event.id} rsvp={rsvp} />;
    return <LazyPublicInvitationRsvp rsvp={rsvp} timezone={event.schedule.timezone ?? 'UTC'} />;
}

function PublicRsvpStrip({ eventId, rsvp }: { eventId: string; rsvp: PublicFeedRsvpBlockProps['rsvp'] }) {
    const t = useTranslations('RsvpPrompt');

    return (
        <section className="mt-5 px-4 pb-5">
            {/* Will you attend? */}
            <RsvpPrompt eventId={eventId} deadline={rsvp.deadline} onAnswer={rsvp.answer} />

            {/* Form */}
            {rsvp.opened !== null && (
                <Modal open onClose={rsvp.close} variant="sheet" size="md" closeLabel={rsvp.labels.close} ariaLabel={t('willYouAttend')}>
                    <Modal.Body className="px-5 pt-12 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                        <div className="smd-invitation" style={FORM_STYLE}>
                            <RsvpForm
                                labels={rsvp.labels}
                                send={rsvp.send}
                                sessions={rsvp.sessions}
                                initialAttending={rsvp.opened}
                                onSent={rsvp.markSent}
                            />
                        </div>
                    </Modal.Body>
                </Modal>
            )}
        </section>
    );
}
