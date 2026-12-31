'use client';

import { useTranslations } from 'next-intl';

import type { HeOrSheValue } from '@/lib/api/types';

// "Your guess", then Boy or Girl.
export function HeOrSheMyGuess({ guess }: { guess: HeOrSheValue }) {
    const t = useTranslations('HeOrShePage');

    return (
        <p className="mt-6 flex flex-col items-center gap-1 text-center">
            <span className="text-xs text-ink-muted">{t('yourGuess')}</span>
            <span className="alegreya text-2xl leading-tight text-ink">{t(guess === 'HE' ? 'he' : 'she')}</span>
        </p>
    );
}
