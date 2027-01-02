'use client';

import { useTranslations } from 'next-intl';

import { VisitorSaveLink } from '@/components/feed/visitor/VisitorSaveLink';
import { useApiErrorMessage } from '@/hooks/useApiErrorMessage';
import type { SaveToAccount } from '@/hooks/useSaveToAccount';
import { trialRefusal } from '@/lib/invitationTrial/refusals';
import { cn } from '@/lib/utils';

// browser: without an account; page: this browser can't keep the key; admin: on an account that can't publish it.
export type TrialKept = 'browser' | 'page' | 'account' | 'admin';

type VisitorKeptNoteProps = {
    // null: nothing to say yet.
    kept: TrialKept | null;
    // null: signed in, or it would be lost on the way.
    account: SaveToAccount | null;
    // The last refusal: a photo or the invitation wasn't taken.
    error: unknown;
};

const NOTE = 'rounded-xl bg-white px-3 py-2 text-center font-sans text-[13px] leading-snug text-pretty shadow-[0_2px_8px_rgba(36,31,26,0.14)]';
const TEXTS = { browser: 'keptNote', page: 'notRemembered', account: 'savedNote', admin: 'adminNote' } as const;

// Over the invitation: how long it is kept and how to keep it longer, and why the server refused something.
export function VisitorKeptNote({ kept, account, error }: VisitorKeptNoteProps) {
    const t = useTranslations('InvitationTrial');
    const describe = useApiErrorMessage();
    const refusal = trialRefusal(error) ? describe(error) : null;
    if (!kept && !refusal) return null;

    return (
        <div className="flex flex-col items-center gap-2 px-3 pt-3 sm:px-4">
            {/* Kept for */}
            {kept && (
                <div className={cn(NOTE, 'text-ink-muted', account && 'pb-0')}>
                    <p>{t(TEXTS[kept])}</p>
                    {/* Keep it on an account */}
                    {account && <VisitorSaveLink {...account} />}
                </div>
            )}
            {/* Refused */}
            {refusal && (
                <p role="alert" className={cn(NOTE, 'text-destructive')}>
                    {refusal}
                </p>
            )}
        </div>
    );
}
