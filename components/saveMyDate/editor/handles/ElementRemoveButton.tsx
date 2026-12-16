'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type MouseEvent, useCallback } from 'react';

import { removeElement } from '@/lib/invitation/addedElements';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import { cn } from '@/lib/utils';

type ElementRemoveButtonProps = {
    elementId: string;
    edit: InvitationEditorState['edit'];
    // Where it sits on its element.
    className?: string;
};

// The ✕ on a spacer or a link button in edit mode (KAN-336, KAN-337). No confirmation: undo brings it back.
export function ElementRemoveButton({ elementId, edit, className }: ElementRemoveButtonProps) {
    const t = useTranslations('InvitationEditor.sections');
    const remove = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            event.stopPropagation();
            edit(removeElement(elementId));
        },
        [edit, elementId],
    );

    return (
        <button
            type="button"
            onClick={remove}
            aria-label={t('delete')}
            title={t('delete')}
            className={cn(
                'z-10 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-ink shadow-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none',
                className,
            )}
        >
            <X className="h-4 w-4" aria-hidden="true" />
        </button>
    );
}
