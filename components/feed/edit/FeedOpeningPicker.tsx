'use client';

import '@/components/openings/openings.css';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef } from 'react';

import { FeedOpeningCard } from '@/components/feed/edit/FeedOpeningCard';
import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';
import { useAfterDelay } from '@/hooks/useAfterDelay';
import { useOpeningComponents } from '@/hooks/useOpeningComponents';
import { useRadioGroupKeys } from '@/hooks/useRadioGroupKeys';
import type { OpeningWords } from '@/lib/openings/opening';
import type { OpeningLook } from '@/lib/openings/openingLook';
import { NO_OPENING, OPENING_CHOICES, type OpeningChoice } from '@/lib/openings/openings';
import { focusStillWithThemeSheet } from '@/lib/themeSheetFocus';
import { cn } from '@/lib/utils';

export type FeedOpeningChoices = {
    value: OpeningChoice;
    look: OpeningLook;
    words: OpeningWords;
    // While a theme loads or Save runs.
    disabled: boolean;
    // Preview is on its way.
    loading: boolean;
    // The host is back from Preview, whose button takes the focus.
    returned: boolean;
    onPick: (choice: OpeningChoice) => void;
    onPreview: () => void;
    onReturned: () => void;
};

// How long an opening may take before Preview spins.
const SPINNER_AFTER = 200;

// The Theme sheet's Opening: the openings and none, each as it looks on this event, and Preview for the one picked.
export function FeedOpeningPicker({ value, look, words, disabled, loading, returned, onPick, onPreview, onReturned }: FeedOpeningChoices) {
    const t = useTranslations('InvitationOpening');
    const headingId = useId();
    const components = useOpeningComponents();
    const onKeyDown = useRadioGroupKeys(OPENING_CHOICES, value, onPick);
    const previewRef = useRef<HTMLButtonElement>(null);

    const spinning = useAfterDelay(loading, SPINNER_AFTER);

    useEffect(() => {
        if (!returned) return;
        // Not out of another dialog, such as the one that asks about leaving.
        if (focusStillWithThemeSheet()) previewRef.current?.focus();
        onReturned();
    }, [returned, onReturned]);

    return (
        <section className="flex flex-col gap-3">
            <h3 id={headingId} className="text-[13px] leading-tight font-medium">
                {t('heading')}
            </h3>

            {/* Choices */}
            <div
                role="radiogroup"
                aria-labelledby={headingId}
                onKeyDown={onKeyDown}
                className={cn('grid grid-cols-3 justify-items-center gap-y-3 [--still:0.24] lg:[--still:0.2]', INVITATION_FONT_CLASSES)}
            >
                {OPENING_CHOICES.map((choice) => (
                    <FeedOpeningCard
                        key={choice}
                        choice={choice}
                        label={choice === NO_OPENING ? t('none') : t(`names.${choice}`)}
                        selected={choice === value}
                        disabled={disabled}
                        look={look}
                        words={words}
                        Component={(choice !== NO_OPENING && components[choice]) || null}
                        onPick={onPick}
                    />
                ))}
            </div>

            {/* Preview */}
            {value !== NO_OPENING && (
                <button
                    ref={previewRef}
                    type="button"
                    disabled={disabled}
                    aria-busy={loading}
                    onClick={onPreview}
                    className="relative min-h-11 rounded-lg bg-(--smd-editor-control) px-3 text-[13px] text-(--smd-editor-text) transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-60"
                >
                    {t('preview')}
                    {spinning && <Loader2 className="absolute top-1/2 right-3 -mt-2 size-4 animate-spin" aria-hidden="true" />}
                </button>
            )}
        </section>
    );
}
