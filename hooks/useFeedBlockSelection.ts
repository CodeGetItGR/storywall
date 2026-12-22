'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { sectionFrame } from '@/lib/invitation/sectionFrame';
import type { InvitationSection } from '@/lib/invitation/sections';

type FeedBlockSelectionOptions = {
    // The block selected as edit mode opens.
    startOn: string | null;
    // The block whose settings are open, or null.
    settingsOf: string | null;
    // Whether the block has something to set.
    canSet: (section: InvitationSection) => boolean;
    openSettings: (id: string) => void;
    closeSettings: () => void;
};

// The block the host is working on in feed edit mode: a tap or keyboard focus selects it. It alone shows its tools, the
// bar's ⚙ opens its settings, and + adds after it. Open settings follow the selection.
export function useFeedBlockSelection(
    sections: readonly InvitationSection[],
    { startOn, settingsOf, canSet, openSettings, closeSettings }: FeedBlockSelectionOptions,
) {
    const [id, setId] = useState<string | null>(startOn);
    const selected = sections.find((section) => section.id === id) ?? null;

    const select = useCallback(
        (next: string) => {
            if (next === id) return;
            setId(next);
            if (!settingsOf || settingsOf === next) return;
            const section = sections.find((item) => item.id === next);
            if (section && canSet(section)) openSettings(next);
            else closeSettings();
        },
        [canSet, closeSettings, id, openSettings, sections, settingsOf],
    );

    // A block just added: selected, and brought into view once it is on the page.
    const arriving = useRef<string | null>(null);
    const selectAdded = useCallback((next: string) => {
        arriving.current = next;
        setId(next);
    }, []);
    useEffect(() => {
        const frame = arriving.current && sectionFrame(arriving.current);
        if (!frame) return;
        arriving.current = null;
        const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        frame.scrollIntoView?.({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    }, [id, sections]);

    return { selected, selectedId: selected?.id ?? null, select, selectAdded };
}
