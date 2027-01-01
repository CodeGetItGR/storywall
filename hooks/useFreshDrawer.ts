'use client';

import { useCallback, useState } from 'react';

// What a drawer was opened for. It stays while the drawer slides away, and `id` tells one opening from the next, which can
// come before that: used as the drawer's key, each opening starts with nothing typed.
export function useFreshDrawer<Subject>() {
    const [opened, setOpened] = useState<{ id: number; subject: Subject } | null>(null);
    const [isOpen, setIsOpen] = useState(false);

    const open = useCallback((subject: Subject) => {
        setOpened((last) => ({ id: (last?.id ?? 0) + 1, subject }));
        setIsOpen(true);
    }, []);
    const close = useCallback(() => setIsOpen(false), []);
    const drop = useCallback(() => setOpened(null), []);

    return { opened, isOpen, open, close, drop };
}
