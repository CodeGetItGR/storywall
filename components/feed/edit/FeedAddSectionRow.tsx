'use client';

import { Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { FeedAddRowButton } from '@/components/feed/edit/FeedAddRowButton';
import type { SectionType } from '@/lib/invitation/sections';

type FeedAddSectionRowProps<T extends SectionType> = { type: T; name: string; onAdd: (type: T) => void; onPreview: (type: T) => void };

// One section in the Add section list (spec item 11): its icon and name add it; the eye at the far right previews it.
export function FeedAddSectionRow<T extends SectionType>({ type, name, onAdd, onPreview }: FeedAddSectionRowProps<T>) {
    const t = useTranslations('InvitationEditor');
    const add = useCallback(() => onAdd(type), [onAdd, type]);
    const preview = useCallback(() => onPreview(type), [onPreview, type]);

    return (
        <li className="flex items-center gap-1">
            {/* Add */}
            <FeedAddRowButton icon={`/icons/sections/${type}.svg`} name={name} onClick={add} />

            {/* Preview */}
            <button
                type="button"
                onClick={preview}
                aria-label={`${t('preview')}: ${name}`}
                title={t('preview')}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
                <Eye className="h-5 w-5" aria-hidden="true" />
            </button>
        </li>
    );
}
