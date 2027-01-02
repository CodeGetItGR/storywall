'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { RefObject } from 'react';

import { cn } from '@/lib/utils';

// The buttons of the setup wizard's lists: one more row under them, and the bin beside each.

export function SetupAddRow({ label, onAdd, ref }: { label: string; onAdd: () => void; ref?: RefObject<HTMLButtonElement | null> }) {
    return (
        <button
            ref={ref}
            type="button"
            onClick={onAdd}
            className="flex min-h-11 items-center gap-2.5 rounded-full pe-2 text-start font-semibold text-ink focus-ring"
        >
            <span className="grid size-6.5 shrink-0 place-items-center rounded-full bg-[#fff0ec] text-[#d9503c]">
                <Plus className="size-4" aria-hidden="true" />
            </span>
            {label}
        </button>
    );
}

export function SetupRemoveRow({ onRemove, className }: { onRemove: () => void; className?: string }) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    return (
        <button
            type="button"
            onClick={onRemove}
            aria-label={t('remove')}
            title={t('remove')}
            className={cn(
                '-me-2.5 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted focus-ring transition-colors hover:bg-[#f6f4f3]',
                className,
            )}
        >
            <Trash2 className="size-5" aria-hidden="true" />
        </button>
    );
}
