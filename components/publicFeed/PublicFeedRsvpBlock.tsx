'use client';

import '@/components/saveMyDate/invitation/invitation.css';

import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';

import { RsvpPrompt } from '@/components/feed/RsvpPrompt';
import { RsvpForm } from '@/components/saveMyDate/invitation/sections/info/RsvpForm';
import { Modal } from '@/components/ui/modal';
import type { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';

type PublicFeedRsvpBlockProps = {
    eventId: string;
    rsvp: ReturnType<typeof usePublicFeedRsvp>;
};

// The form's own stylesheet reads the invitation's colours; on the feed it takes the app's.
const FORM_STYLE = { '--primary': 'var(--color-primary)', '--btn-text': '#fff', background: 'transparent' } as CSSProperties;

// The signed-out page's RSVP block (feedRsvp, KAN-246): the member's card, then the invitation's form in a sheet.
export function PublicFeedRsvpBlock({ eventId, rsvp }: PublicFeedRsvpBlockProps) {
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
