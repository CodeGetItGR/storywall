'use client';

import { ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

type FeedReadyTextsRowProps = { onOpen: () => void };

// The invitation text section's way into its ready-made texts (KAN-341), at the top of its sheet.
export function FeedReadyTextsRow({ onOpen }: FeedReadyTextsRowProps) {
    const t = useTranslations('FeedLayout.readyTexts');

    return (
        <button
            type="button"
            onClick={onOpen}
            className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg bg-(--smd-editor-control) px-3 text-left text-[13px] text-(--smd-editor-text) transition-colors hover:bg-white/10"
        >
            {t('title')}
            <ChevronRight className="h-4 w-4 text-(--smd-editor-muted)" aria-hidden="true" />
        </button>
    );
}
