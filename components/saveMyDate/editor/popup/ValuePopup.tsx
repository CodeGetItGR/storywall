'use client';

import '@/components/saveMyDate/editor/editor.css';

import { useTranslations } from 'next-intl';
import { type ReactNode, type RefObject, useRef } from 'react';
import { createPortal } from 'react-dom';

import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { MD_MEDIA_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { useTextToolbarPlacement } from '@/hooks/useTextToolbarPlacement';
import { useValuePopupDismiss } from '@/hooks/useValuePopupDismiss';
import { cn } from '@/lib/utils';

type ValuePopupProps = {
    // The control on the page that opened it.
    anchor: HTMLElement | null;
    // Its name for screen readers: the control's label.
    label: string;
    onClose: () => void;
    // Lets the control finish it when tapped again.
    finishRef?: RefObject<(() => void) | null>;
    // The one field: its label and input.
    children: ReactNode;
};

// A small popup with one field, for a value the page hides behind an icon or a button (spec design 2). It floats next
// to the control on a computer and docks above the keyboard on a phone, like the text toolbar.
export function ValuePopup({ anchor, label, onClose, finishRef, children }: ValuePopupProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const ref = useRef<HTMLDivElement>(null);
    const docked = !useMediaQuery(MD_MEDIA_QUERY);
    const keyboardInset = useKeyboardInset();
    useTextToolbarPlacement(anchor, ref, docked, keyboardInset);

    const { done, onKeyDown } = useValuePopupDismiss({ ref, anchor, onClose, finishRef });

    return createPortal(
        <div
            ref={ref}
            role="dialog"
            aria-label={label}
            onKeyDown={onKeyDown}
            data-docked={docked || undefined}
            style={docked ? { bottom: keyboardInset } : undefined}
            className={cn(
                'smd-editor fixed z-30 flex flex-col gap-3 rounded-[14px] border border-(--smd-editor-line) bg-(--smd-editor-bar) p-3 text-(--smd-editor-text) shadow-[0_12px_32px_rgba(0,0,0,0.42)] backdrop-blur-md',
                docked ? 'inset-x-2 mb-[max(0.5rem,env(safe-area-inset-bottom))]' : 'top-0 left-0 w-80 max-w-[calc(100vw-16px)]',
            )}
        >
            {/* Field */}
            {children}
            {/* Done */}
            <button
                type="button"
                onClick={done}
                className="h-11 self-end rounded-[10px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:bg-primary-dark focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
                {t('done')}
            </button>
        </div>,
        document.body,
    );
}
