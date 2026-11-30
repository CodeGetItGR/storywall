'use client';

import { Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ContentTranslationState } from '@/hooks/useContentTranslation';
import { cn } from '@/lib/utils';

interface TranslateToggleProps {
    translation: ContentTranslationState;
    // onDark: over the media viewer's dark overlay.
    tone?: 'default' | 'onDark';
    className?: string;
}

// "Translate" / "Show original" under a post, caption, comment or reply. Owns no state: renders what
// useContentTranslation returns.
export function TranslateToggle({ translation, tone = 'default', className }: TranslateToggleProps) {
    const t = useTranslations('PostTranslation');
    const muted = tone === 'onDark' ? 'text-white/70' : 'text-ink-faint';

    if (translation.isUnavailable) {
        return <p className={cn('flex min-h-10 items-center text-xs', muted, className)}>{t('unavailable')}</p>;
    }

    return (
        <div className={cn('flex flex-col items-start', className)}>
            {/* Toggle */}
            <button
                type="button"
                onClick={translation.toggle}
                disabled={translation.isPending}
                className={cn(
                    'inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold transition-colors disabled:opacity-70',
                    muted,
                    tone === 'onDark' ? 'hover:text-white' : 'hover:text-ink',
                )}
            >
                {translation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                {translation.isShowingTranslation ? t('showOriginal') : t('translate')}
            </button>

            {/* Error */}
            {translation.error && (
                <p role="status" className={cn('text-xs', tone === 'onDark' ? 'text-white' : 'text-status-danger')}>
                    {t('failed')}
                </p>
            )}
        </div>
    );
}
