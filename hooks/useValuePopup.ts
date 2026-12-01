'use client';

import { useCallback, useId, useState, useSyncExternalStore } from 'react';

// Which popup is open on the page: opening one closes any other (KAN-326).
let openId: string | null = null;
const listeners = new Set<() => void>();

function setOpenId(next: string | null) {
    openId = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

const snapshot = () => openId;
const serverSnapshot = () => null;

// A small popup with one field, opened from a control on the page (spec design 2). anchor is the control: the popup
// sits next to it on a computer, and it is scrolled clear of the docked popup on a phone.
export function useValuePopup() {
    const id = useId();
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    const isOpen = useSyncExternalStore(subscribe, snapshot, serverSnapshot) === id;

    const open = useCallback(
        (control: HTMLElement) => {
            setAnchor(control);
            setOpenId(id);
        },
        [id],
    );

    const close = useCallback(() => {
        if (openId === id) setOpenId(null);
    }, [id]);

    return { isOpen, anchor, open, close };
}
