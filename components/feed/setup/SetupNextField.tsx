'use client';

import { ArrowDown, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { keepTextFocus } from '@/components/saveMyDate/editor/text/TextToolbarButton';

// Beside the one field that shows while the host types: on to the next field, and after the last one the whole form again.
export function SetupNextField({ isLast, onNext }: { isLast: boolean; onNext: () => void }) {
    const t = useTranslations('InvitationEditor.tour');
    const label = isLast ? t('done') : t('next');
    const Icon = isLast ? Check : ArrowDown;

    return (
        <button
            type="button"
            onMouseDown={keepTextFocus}
            onClick={onNext}
            aria-label={label}
            title={label}
            className="absolute right-4 bottom-3.5 grid size-12 place-items-center rounded-full bg-(image:--logo) text-white shadow-md focus-ring transition-transform active:scale-[0.97]"
        >
            <Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
        </button>
    );
}
