'use client';

import { useCallback, useState } from 'react';

// The one item of a list whose settings are open. It closes by itself when
// the item goes away (deleted, or an undo took it back). `requested` opens an item from outside the list:
// at first, and again each time it names another one.
export function useSettingsItem<T extends { id: string }>(items: readonly T[], requested: string | null = null) {
    const [openId, setOpenId] = useState<string | null>(requested);
    const [asked, setAsked] = useState(requested);
    const item = items.find((entry) => entry.id === openId) ?? null;
    if (requested !== asked) {
        setAsked(requested);
        if (requested !== null) setOpenId(requested);
    } else if (openId !== null && item === null) {
        // Forget an item that went away, so a redo that brings it back doesn't open it again.
        setOpenId(null);
    }

    const open = useCallback((id: string) => setOpenId(id), []);
    const close = useCallback(() => setOpenId(null), []);

    return { item, open, close };
}
