'use client';

import { useTranslations } from 'next-intl';

import type { ThemeRadioOption } from '@/components/manage/ThemePresetRadioGroup';
import { readThemeChoice } from '@/lib/feedThemes';

// The small Preview button under a Save my date theme card on the wizard's Theme step (KAN-345).
export function ThemePreviewButton({ option, onOpen }: { option: ThemeRadioOption; onOpen: (slug: string) => void }) {
    const t = useTranslations('CreateEventPage.wizard');
    const slug = readThemeChoice(option.id);
    if (slug === null) return null;

    function handleClick() {
        if (slug !== null) onOpen(slug);
    }

    return (
        <button
            type="button"
            onClick={handleClick}
            aria-label={t('theme.previewLabel', { name: option.label })}
            className="min-h-11 self-center px-1 text-sm font-bold text-ink underline underline-offset-3 focus-ring"
        >
            {t('details.preview')}
        </button>
    );
}
