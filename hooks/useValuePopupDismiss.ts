'use client';

import { type KeyboardEvent, type RefObject, useCallback, useEffect } from 'react';
import { flushSync } from 'react-dom';

// How far a finger may move and still be a tap, not a scroll.
const TAP_SLOP = 10;

type ValuePopupDismiss = {
    // The popup's box.
    ref: RefObject<HTMLDivElement | null>;
    // The control on the page that opened it.
    anchor: HTMLElement | null;
    onClose: () => void;
    // Set by the opener, so a second tap on its control can finish the popup.
    finishRef?: RefObject<(() => void) | null>;
};

// How a value popup ends (KAN-326). Leaving the field saves it: Done, Enter, Escape, a tap outside or on its control
// again. A link the field refuses keeps it open. Focus goes back to the control, except after a tap elsewhere.
export function useValuePopupDismiss({ ref, anchor, onClose, finishRef }: ValuePopupDismiss) {
    // Blurs the field, so it saves, and closes unless the field refused it. True when it closed.
    const finish = useCallback(() => {
        const popup = ref.current;
        const focused = document.activeElement;
        // Synchronously, so the field's refusal is on the page before the check below.
        if (popup && focused instanceof HTMLElement && popup.contains(focused)) flushSync(() => focused.blur());
        if (popup?.querySelector('[aria-invalid="true"]')) return false;
        onClose();
        return true;
    }, [onClose, ref]);

    // Done, Enter, Escape and the control: focus goes back to the control.
    const done = useCallback(() => {
        if (finish()) anchor?.focus();
    }, [anchor, finish]);

    useEffect(() => {
        if (!finishRef) return;
        finishRef.current = done;
        return () => {
            if (finishRef.current === done) finishRef.current = null;
        };
    }, [done, finishRef]);

    const onKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                // The editor's own Escape (leaving a text, closing a panel) must not run too.
                event.stopPropagation();
                done();
                return;
            }
            if (event.key === 'Enter' && event.target instanceof HTMLInputElement && !event.nativeEvent.isComposing) {
                event.preventDefault();
                done();
            }
        },
        [done],
    );

    // A tap anywhere else saves and closes it. Only a tap: a finger that scrolls the page leaves it open.
    useEffect(() => {
        let press: { id: number; x: number; y: number } | null = null;

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target;
            const inside = target instanceof Node && (ref.current?.contains(target) || anchor?.contains(target));
            press = inside ? null : { id: event.pointerId, x: event.clientX, y: event.clientY };
        };
        const onPointerUp = (event: PointerEvent) => {
            const started = press;
            press = null;
            if (!started || event.pointerId !== started.id) return;
            if (Math.hypot(event.clientX - started.x, event.clientY - started.y) > TAP_SLOP) return;
            finish();
        };
        const onPointerCancel = () => {
            press = null;
        };

        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('pointerup', onPointerUp);
        document.addEventListener('pointercancel', onPointerCancel);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('pointerup', onPointerUp);
            document.removeEventListener('pointercancel', onPointerCancel);
        };
    }, [anchor, finish, ref]);

    // The field takes focus at once, so a phone opens its keyboard within the tap.
    useEffect(() => {
        ref.current?.querySelector<HTMLElement>('input, textarea')?.focus();
    }, [ref]);

    return { done, onKeyDown };
}
