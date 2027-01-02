'use client';

import { type KeyboardEvent, type MouseEvent, useCallback, useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

import { useValuePopup } from '@/hooks/useValuePopup';
import { type LinkElement, linkTextOf, setLinkElement } from '@/lib/invitation/addedElements';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';

// A link button a host added, in edit mode (KAN-337, following KAN-326): its text is typed on the page and saved as
// one undo step when the host leaves it; its address is typed in the popup next to it.
export function useLinkElementTool(element: LinkElement, edit: InvitationEditorState['edit']) {
    const labelRef = useRef<HTMLSpanElement>(null);
    const popup = useValuePopup();
    const { open, finish, isOpen, anchor, close: closeAddress, finishRef } = popup;
    const { id, text } = element;

    // The page shows the saved text, unless the host is typing it (an undo brings the old text back).
    useLayoutEffect(() => {
        const label = labelRef.current;
        if (label && label.ownerDocument.activeElement !== label && label.textContent !== text) label.textContent = text;
    }, [text]);

    const save = useCallback(() => {
        const label = labelRef.current;
        if (!label) return;
        const next = linkTextOf(label.textContent ?? '');
        label.textContent = next;
        if (next !== text) edit(setLinkElement(id, { text: next }));
    }, [edit, id, text]);

    // One line: Enter saves, Escape puts the saved text back.
    const onKeyDown = useCallback(
        (event: KeyboardEvent<HTMLSpanElement>) => {
            if (event.key !== 'Enter' && event.key !== 'Escape') return;
            event.preventDefault();
            if (event.key === 'Escape' && labelRef.current) labelRef.current.textContent = text;
            labelRef.current?.blur();
        },
        [text],
    );

    // A tap on the text types in it; it isn't a tap on the block.
    const stopTap = useCallback((event: MouseEvent) => event.stopPropagation(), []);

    // Opens within the tap, so a phone shows its keyboard. Tapped again, it saves and closes.
    const toggleAddress = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            event.stopPropagation();
            if (isOpen) {
                finish();
                return;
            }
            const control = event.currentTarget;
            flushSync(() => open(control));
        },
        [finish, isOpen, open],
    );

    const saveAddress = useCallback((url: string) => edit(setLinkElement(id, { url })), [edit, id]);

    return { labelRef, save, onKeyDown, stopTap, isOpen, anchor, closeAddress, finishRef, toggleAddress, saveAddress };
}
