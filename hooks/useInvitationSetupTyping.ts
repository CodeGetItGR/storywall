'use client';

import { type FocusEvent, type KeyboardEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { SetupTyping } from '@/lib/invitationSetup/stage';

// Where the picture is over the sheet, not beside it (Tailwind's `lg` and up).
const STACKED = '(width < 64rem)';

// The fields the keyboard types in. A date and a time have pickers of their own.
const TEXT_FIELD =
    '[data-setup-body] :is(input:not([type=date], [type=time], [type=file], [type=checkbox], [type=radio], [type=hidden]), textarea):enabled';

// How long the form waits for the keyboard to slide away, at most.
const KEYBOARD_GONE_MS = 700;

type TextField = HTMLInputElement | HTMLTextAreaElement;

// While the phone keyboard is open the setup wizard shows only the field being typed in, so the picture keeps the rest of
// the screen (owner, 2026-12-25). typing: null while the whole form shows. next: on to the next field, and after the last
// one it closes the keyboard. The handlers go on the wizard's screen. screen: the step or the form that shows; the next one
// shows whole, even with the keyboard still open.
export function useInvitationSetupTyping(root: RefObject<HTMLElement | null>, screen: string) {
    const [field, setField] = useState<{ typing: SetupTyping; isLast: boolean; screen: string } | null>(null);
    const typed = useRef<TextField | null>(null);
    const leaving = useRef<number | undefined>(undefined);
    const { open, note } = useKeyboardOpen();
    const isStacked = useMediaQuery(STACKED);
    const here = field?.screen === screen ? field : null;
    const typing = open && isStacked ? (here?.typing ?? null) : null;
    const isTyping = typing !== null;

    const forget = useCallback(() => {
        typed.current?.removeAttribute('data-setup-typed');
        setField(null);
    }, []);

    const onFocus = useCallback(
        ({ target }: FocusEvent<HTMLElement>) => {
            const fields = textFields(root.current);
            const index = fields.indexOf(target as unknown as TextField);
            // On the picture, the form waits for the keyboard to slide away (onBlur).
            if (index < 0 && !target.closest('form')) return;
            window.clearTimeout(leaving.current);
            typed.current?.removeAttribute('data-setup-typed');
            if (index < 0) {
                setField(null);
                return;
            }
            if (!here) note();
            typed.current = fields[index];
            typed.current.setAttribute('data-setup-typed', '');
            fields.forEach((item, at) => {
                // Enter is a new line in a longer text, and beside the picture it sends the step.
                if (item instanceof HTMLInputElement) item.enterKeyHint = !isStacked ? '' : at === fields.length - 1 ? 'done' : 'next';
            });
            setField({ typing: { part: typed.current.dataset.setupPart ?? null }, isLast: index === fields.length - 1, screen });
        },
        [here, isStacked, note, root, screen],
    );

    // The field stays until the keyboard is gone, so the form doesn't come back over it.
    const onBlur = useCallback(() => {
        window.clearTimeout(leaving.current);
        leaving.current = window.setTimeout(forget, KEYBOARD_GONE_MS);
    }, [forget]);
    useEffect(() => () => window.clearTimeout(leaving.current), []);

    const next = useCallback(() => {
        const fields = textFields(root.current);
        const after = typed.current && fields[fields.indexOf(typed.current) + 1];
        if (!after) {
            typed.current?.blur();
            return;
        }
        after.focus({ preventScroll: true });
        // At the end of what is there. An email field has no such thing.
        if (after.selectionStart !== null) after.setSelectionRange(after.value.length, after.value.length);
    }, [root]);

    // The keyboard's own button does what the arrow does, instead of sending the form.
    const onKeyDown = useCallback(
        (event: KeyboardEvent<HTMLElement>) => {
            if (!isTyping || event.key !== 'Enter' || event.nativeEvent.isComposing || event.target !== typed.current) return;
            if (typed.current instanceof HTMLTextAreaElement) return;
            event.preventDefault();
            next();
        },
        [isTyping, next],
    );

    // The form comes back at the field the host was on.
    const wasTyping = useRef(false);
    useLayoutEffect(() => {
        if (wasTyping.current && !isTyping) typed.current?.scrollIntoView({ block: 'center' });
        wasTyping.current = isTyping;
    }, [isTyping]);

    return { typing, isLast: here?.isLast ?? false, next, handlers: { onFocus, onBlur, onKeyDown } };
}

const textFields = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<TextField>(TEXT_FIELD) ?? []);
