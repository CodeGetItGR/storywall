'use client';

import '@/components/saveMyDate/invitation/invitation.css';

import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, useId } from 'react';

import { HeOrSheCardShell } from '@/components/feed/HeOrSheCardShell';
import { HeOrSheGuessRow } from '@/components/feed/HeOrSheGuessRow';
import { HeOrSheMyGuess } from '@/components/feed/HeOrSheMyGuess';
import { TallyBar } from '@/components/heOrShe/TallyBar';
import { RsvpHoneypot, RsvpNameField } from '@/components/saveMyDate/invitation/sections/info/RsvpGuestFields';
import { useGuestVote } from '@/hooks/useGuestVote';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventTypeConvention } from '@/lib/api/types';
import type { GuestVoteSource } from '@/lib/guestVote';
import { HE_OR_SHE_MODULE } from '@/lib/heOrShe';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

type GuestVoteCardProps = GuestVoteSource & { eventType: EventTypeConvention };

// Boy or Girl? on an invitation without Social Feed, for a guest with no account: a tap, the name, then the counts. The
// choices stay, with the vote marked, so another tap changes it. Once voting closes: the result.
export function GuestVoteCard({ token, eventId, eventType }: GuestVoteCardProps) {
    const t = useTranslations('HeOrShePage');
    const title = useModuleCopy(eventType)(HE_OR_SHE_MODULE).name;
    const vote = useGuestVote({ token, eventId });
    const { view, picked } = vote;
    if (!view) return null;
    const closed = view.status === 'CLOSED';

    return (
        <HeOrSheCardShell title={title} closesTime={vote.closesTime}>
            {/* Guess */}
            {!closed && <HeOrSheGuessRow isSending={vote.isSending} error={vote.error} selected={picked ?? view.myGuess} onGuessAction={vote.pick} />}

            {/* Name */}
            {!closed && picked && <GuestVoteName vote={vote} />}

            {/* Closed */}
            {closed && view.myGuess && <HeOrSheMyGuess guess={view.myGuess} />}
            {closed && <p className="mt-6 text-center text-sm font-semibold text-ink">{t('closed')}</p>}

            {/* Tally */}
            <div aria-live="polite">
                {view.tally && (
                    <div className="mt-6">
                        <TallyBar tally={view.tally} />
                    </div>
                )}
            </div>
        </HeOrSheCardShell>
    );
}

// The card is light on every theme, so the RSVP form's styles take the app's colours, not the theme's around it.
const FORM_STYLE = {
    '--site-text': 'var(--ink)',
    '--body-font': 'var(--font-sans)',
    '--btn-font': 'var(--font-sans)',
    '--btn-bg': 'var(--color-primary)',
    '--btn-text': '#fff',
    background: 'transparent',
} as CSSProperties;

// Who is voting: the RSVP form's own name field.
function GuestVoteName({ vote }: { vote: ReturnType<typeof useGuestVote> }) {
    const id = useId();
    const t = useTranslations('HeOrShePage');
    const labels = INVITATION_LABELS[useLocale() === 'en' ? 'en' : 'el'];

    return (
        <div className="smd-invitation mt-5 text-base" style={FORM_STYLE}>
            <form className="rsvp-form" onSubmit={vote.submit}>
                {/* Name */}
                <RsvpNameField id={id} labels={labels} defaultValue={vote.name} autoFocus />
                <RsvpHoneypot />

                {/* Send */}
                <button className="theme-btn rsvp-btn" type="submit" disabled={vote.isSending}>
                    {t('send')}
                </button>
                {vote.nameMissing && (
                    <p role="alert" className="rsvp-status error">
                        {labels.rsvpNameMissing}
                    </p>
                )}
            </form>
        </div>
    );
}
