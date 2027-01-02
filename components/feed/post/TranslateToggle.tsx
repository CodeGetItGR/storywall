'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ContentTranslationState } from '@/hooks/useContentTranslation';
import { cn } from '@/lib/utils';

interface TranslateToggleProps {
    translation: ContentTranslationState;
    // onDark: over the media viewer's dark overlay.
    tone?: 'default' | 'onDark';
    // false: the caller renders the error line itself (TranslateError), e.g. under a row of actions.
    showError?: boolean;
    className?: string;
}

interface TranslateErrorProps {
    translation: ContentTranslationState;
    tone?: 'default' | 'onDark';
    className?: string;
}

// The failure line. The live region is always in the page, so the text is announced when it appears.
export function TranslateError({ translation, tone = 'default', className }: TranslateErrorProps) {
    const t = useTranslations('PostTranslation');

    return (
        <p role="status" className={cn('text-xs', tone === 'onDark' ? 'text-white' : 'text-status-danger', className)}>
            {translation.error && !translation.isUnavailable ? t('failed') : null}
        </p>
    );
}

// "Translate" / "Show original" under a post, caption, comment or reply. Owns no state: renders what
// useContentTranslation returns.
export function TranslateToggle({ translation, tone = 'default', showError = true, className }: TranslateToggleProps) {
    const t = useTranslations('PostTranslation');
    const muted = tone === 'onDark' ? 'text-white/70' : 'text-ink-faint';

    function handleClick() {
        if (translation.isPending) return;
        translation.toggle();
    }

    if (translation.isUnavailable) {
        return <p className={cn('flex min-h-10 items-center text-xs', muted, className)}>{t('unavailable')}</p>;
    }

    return (
        <div className={cn('flex flex-col items-start', className)}>
            {/* Toggle */}
            <button
                type="button"
                onClick={handleClick}
                aria-disabled={translation.isPending}
                className={cn(
                    'inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold transition-colors',
                    translation.isPending && 'opacity-70',
                    muted,
                    tone === 'onDark' ? 'hover:text-white' : 'hover:text-ink',
                )}
            >
                {translation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                {translation.isShowingTranslation ? t('showOriginal') : t('translate')}
            </button>

            {/* Error */}
            {showError && <TranslateError translation={translation} tone={tone} />}
        </div>
    );
}
