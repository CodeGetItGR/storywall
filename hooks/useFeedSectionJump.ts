'use client';

import { useCallback, useEffect, useState } from 'react';

import type { FeedMode, FeedPageMode } from '@/lib/feedMode';
import type { InvitationSection } from '@/lib/invitation/sections';

function scrollToSection(id: string): boolean {
    const target = document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(id)}"]`);
    target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    return Boolean(target);
}

// A section picked in ☰ (KAN-320): Social Feed switches to the Invitation and scrolls to it once it is drawn; the
// one page scrolls to it where it is.
export function useFeedSectionJump(pageMode: FeedPageMode | null, selectMode: (mode: FeedMode) => void) {
    const [pending, setPending] = useState<string | null>(null);

    useEffect(() => {
        if (pending === null || pageMode !== 'invitation') return;
        // The invitation draws after the switch: try on the next frames until the section is there.
        let frame = 0;
        let tries = 0;
        const attempt = () => {
            if (scrollToSection(pending) || ++tries > 30) {
                setPending(null);
                return;
            }
            frame = requestAnimationFrame(attempt);
        };
        frame = requestAnimationFrame(attempt);
        return () => cancelAnimationFrame(frame);
    }, [pageMode, pending]);

    return useCallback(
        (section: InvitationSection) => {
            if (pageMode === 'feed') {
                setPending(section.id);
                selectMode('invitation');
                return;
            }
            scrollToSection(section.id);
        },
        [pageMode, selectMode],
    );
}
