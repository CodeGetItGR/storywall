'use client';

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';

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
    // Set by the open popup: saves and closes it as Done does.
    const finishRef = useRef<(() => void) | null>(null);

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

    // The control tapped again: the open popup saves and closes.
    const finish = useCallback(() => finishRef.current?.(), []);

    // A control that leaves the page takes its popup with it.
    useEffect(
        () => () => {
            if (openId === id) setOpenId(null);
        },
        [id],
    );

    return { isOpen, anchor, open, close, finish, finishRef };
}
