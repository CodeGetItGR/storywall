'use client';

import { useTranslations } from 'next-intl';
import { type ChangeEvent, useCallback } from 'react';

import { FIELD_INPUT, PICKED } from '@/components/feed/setup/setupStyles';
import { SetupTick } from '@/components/feed/setup/SetupTick';
import { Skeleton } from '@/components/ui/skeleton';
import { useInvitationSetupTexts } from '@/hooks/useInvitationSetupTexts';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { cn } from '@/lib/utils';

// The invitation text: a ready one, or the host's own words.
export function TextStep({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationSetup');
    const tFeed = useTranslations('FeedLayout.readyTexts');
    const tEditor = useTranslations('InvitationEditor');
    const texts = useInvitationSetupTexts(wizard.draft);
    const { retry, write } = texts;
    const reload = useCallback(() => void retry(), [retry]);
    const type = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => write(event.target.value), [write]);

    return (
        <div className="flex flex-col gap-2">
            {/* Ready texts */}
            {texts.isLoading && (
                <>
                    <Skeleton className="h-14 rounded-2xl" />
                    <Skeleton className="h-14 rounded-2xl" />
                    <Skeleton className="h-14 rounded-2xl" />
                </>
            )}
            {texts.isError && (
                <p role="alert" className="flex flex-wrap items-center gap-x-3 text-sm text-ink-muted">
                    {tFeed('loadFailed')}
                    <button type="button" onClick={reload} className="min-h-11 font-semibold text-ink underline underline-offset-4 focus-ring">
                        {tEditor('retry')}
                    </button>
                </p>
            )}
            {!texts.noneReady && (
                <div role="radiogroup" aria-label={t('steps.text')} className="flex flex-col gap-1">
                    {texts.texts.map((text) => (
                        <TextChoice key={text.id} body={text.body} checked={texts.checked === text.id} onPick={texts.pick} />
                    ))}

                    {/* The host's own */}
                    <button
                        type="button"
                        role="radio"
                        aria-checked={texts.writing}
                        onClick={texts.pickOwn}
                        className={cn(CHOICE, 'text-base font-semibold', PICKED)}
                    >
                        {t('ownText')}
                        <SetupTick checked={texts.writing} />
                    </button>
                </div>
            )}
            {texts.writing && (
                <textarea
                    rows={3}
                    data-setup-part="text"
                    value={texts.text}
                    onChange={type}
                    maxLength={5000}
                    aria-label={t('ownText')}
                    className={cn(FIELD_INPUT, 'mt-0 resize-none leading-snug')}
                />
            )}
        </div>
    );
}

const CHOICE =
    'grid w-full grid-cols-[minmax(0,1fr)_24px] items-center gap-3 rounded-2xl px-3.5 py-3 text-start text-ink focus-ring transition-colors hover:bg-[#f6f4f3]';

function TextChoice({ body, checked, onPick }: { body: string; checked: boolean; onPick: (body: string) => void }) {
    const pick = useCallback(() => onPick(body), [body, onPick]);
    return (
        <button
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={pick}
            className={cn(CHOICE, 'font-editorial text-[17px] leading-snug whitespace-pre-line', PICKED)}
        >
            {body}
            <SetupTick checked={checked} />
        </button>
    );
}
