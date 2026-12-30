'use client';

import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useId, useState } from 'react';

import { OldPlansOnlyList } from '@/components/admin/priceTable/OldPlansOnlyList';
import type { OldPlansOnlyDto } from '@/lib/api/types';

// Codes, or add-ons, that no plan on sale takes any more. Show lists them, and each opens to be changed.
export function OldPlansOnlyBanner({
    message,
    items,
    onOpenAction,
}: {
    message: string;
    items: OldPlansOnlyDto[];
    onOpenAction: (item: OldPlansOnlyDto) => void;
}) {
    const t = useTranslations('ManagePage.setupChecklist');
    const listId = useId();
    const [isOpen, setIsOpen] = useState(false);
    const toggle = useCallback(() => setIsOpen((current) => !current), []);

    if (items.length === 0) return null;

    return (
        <div className="rounded-lg bg-status-warn-wash px-4 py-2">
            <div className="flex items-center gap-2.5">
                <TriangleAlert className="h-4 w-4 shrink-0 text-status-warn" aria-hidden="true" />
                <p className="min-w-0 flex-1 text-sm font-semibold text-status-warn">{message}</p>
                <button
                    type="button"
                    onClick={toggle}
                    aria-expanded={isOpen}
                    aria-controls={listId}
                    className="min-h-8 shrink-0 px-1 text-sm font-semibold text-ink underline-offset-4 hover:underline"
                >
                    {isOpen ? t('collapse') : t('expand')}
                </button>
            </div>
            <div id={listId} hidden={!isOpen} className="pt-1 pb-1.5 pl-6.5">
                <OldPlansOnlyList items={items} onOpenAction={onOpenAction} />
            </div>
        </div>
    );
}
