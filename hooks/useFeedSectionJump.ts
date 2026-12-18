'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import type { FeedMode, FeedPageMode } from '@/lib/feedMode';
import type { InvitationSection } from '@/lib/invitation/sections';
import { replacePageUrl } from '@/lib/overlayHistory';

// ?section=: a section picked in ☰ on another page of the event (useEventPageBar).
export const SECTION_PARAM = 'section';

// How long to wait for the section to be drawn: a link from another page waits for the layout too.
const WAIT_MS = 4000;

function scrollToSection(id: string): boolean {
    const target = document.querySelector<HTMLElement>(`[data-section-id="${CSS.escape(id)}"]`);
    target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    return Boolean(target);
}

function withoutSectionParam(): string {
    const url = new URL(window.location.href);
    url.searchParams.delete(SECTION_PARAM);
    return `${url.pathname}${url.search}${url.hash}`;
}

// A section picked in ☰ (KAN-320): Social Feed switches to the Invitation and scrolls to it once it is drawn; the
// one page scrolls to it where it is. A link with ?section= does the same when the page opens.
export function useFeedSectionJump(pageMode: FeedPageMode | null, selectMode: (mode: FeedMode) => void) {
    const linked = useSearchParams().get(SECTION_PARAM);
    const [pending, setPending] = useState<string | null>(linked);

    // The link's section is read once: the param leaves the address.
    useEffect(() => {
        if (linked) replacePageUrl(withoutSectionParam());
    }, [linked]);

    useEffect(() => {
        if (pending === null || pageMode === null) return;
        if (pageMode === 'feed') {
            selectMode('invitation');
            return;
        }
        // The section draws after the switch, or once the page has its layout: try on the next frames until it's there.
        let frame = 0;
        const start = performance.now();
        const attempt = () => {
            if (scrollToSection(pending) || performance.now() - start > WAIT_MS) {
                setPending(null);
                return;
            }
            frame = requestAnimationFrame(attempt);
        };
        frame = requestAnimationFrame(attempt);
        return () => cancelAnimationFrame(frame);
    }, [pageMode, pending, selectMode]);

    return useCallback(
        (section: InvitationSection) => {
            // Social Feed: the effect above switches to the Invitation, then scrolls.
            if (pageMode === 'feed') {
                setPending(section.id);
                return;
            }
            scrollToSection(section.id);
        },
        [pageMode],
    );
}
