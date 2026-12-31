'use client';

import { useTranslations } from 'next-intl';

import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import { isTrialRefusal } from '@/lib/invitationTrial/workingCopy';
import { cn } from '@/lib/utils';

type VisitorKeptNoteProps = {
    signedOut: boolean;
    // false: this browser can't keep the key.
    remembered: boolean;
    // The last refusal: a photo or the invitation wasn't taken.
    error: unknown;
};

const NOTE = 'rounded-xl bg-white px-3 py-2 text-center font-sans text-[13px] leading-snug text-pretty shadow-[0_2px_8px_rgba(36,31,26,0.14)]';

// Over the invitation: how long it is kept without an account, and why the server refused something.
export function VisitorKeptNote({ signedOut, remembered, error }: VisitorKeptNoteProps) {
    const t = useTranslations('InvitationTrial');
    const describe = useApiErrorMessage();
    const refusal = isTrialRefusal(error) ? describe(error) : null;
    if (!signedOut && !refusal) return null;

    return (
        <div className="flex flex-col items-center gap-2 px-3 pt-3 sm:px-4">
            {/* Kept for */}
            {signedOut && <p className={cn(NOTE, 'text-ink-muted')}>{remembered ? t('keptNote') : t('notRemembered')}</p>}
            {/* Refused */}
            {refusal && (
                <p role="alert" className={cn(NOTE, 'text-destructive')}>
                    {refusal}
                </p>
            )}
        </div>
    );
}
