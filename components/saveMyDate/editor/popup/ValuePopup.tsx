'use client';

import { useTranslations } from 'next-intl';
import { type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef } from 'react';
import { createPortal, flushSync } from 'react-dom';

import { useKeyboardInset } from '@/hooks/useKeyboardInset';
import { MD_MEDIA_QUERY, useMediaQuery } from '@/hooks/useMediaQuery';
import { useTextToolbarPlacement } from '@/hooks/useTextToolbarPlacement';
import { cn } from '@/lib/utils';

type ValuePopupProps = {
    // The control on the page that opened it.
    anchor: HTMLElement | null;
    onClose: () => void;
    // The one field: its label and input.
    children: ReactNode;
};

// A small popup with one field, for a value the page hides behind an icon or a button (spec design 2). It floats next
// to the control on a computer and docks above the keyboard on a phone, like the text toolbar.
export function ValuePopup({ anchor, onClose, children }: ValuePopupProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const ref = useRef<HTMLDivElement>(null);
    const docked = !useMediaQuery(MD_MEDIA_QUERY);
    const keyboardInset = useKeyboardInset();
    useTextToolbarPlacement(anchor, ref, docked, keyboardInset);

    // Leaving the field saves it; a link the field refuses keeps the popup open.
    const finish = useCallback(() => {
        const popup = ref.current;
        const focused = document.activeElement;
        // Synchronously, so the field's refusal is on the page before the check below.
        if (popup && focused instanceof HTMLElement && popup.contains(focused)) flushSync(() => focused.blur());
        if (popup?.querySelector('[aria-invalid="true"]')) return;
        onClose();
    }, [onClose]);

    const onKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'Escape' || (event.key === 'Enter' && event.target instanceof HTMLInputElement)) {
                event.preventDefault();
                finish();
            }
        },
        [finish],
    );

    // A tap anywhere else closes it. The field has already lost focus, so what was typed is saved.
    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            const target = event.target;
            if (target instanceof Node && (ref.current?.contains(target) || anchor?.contains(target))) return;
            onClose();
        };
        document.addEventListener('pointerdown', onPointerDown);
        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, [anchor, onClose]);

    // The field takes focus at once, so a phone opens its keyboard within the tap.
    useEffect(() => {
        ref.current?.querySelector<HTMLElement>('input, textarea')?.focus();
    }, []);

    return createPortal(
        <div
            ref={ref}
            role="dialog"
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
                onClick={finish}
                className="h-11 self-end rounded-[10px] bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:bg-primary-dark focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            >
                {t('done')}
            </button>
        </div>,
        document.body,
    );
}
