'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { FeedMode, FeedPageMode } from '@/lib/feedMode';
import { scrollToFeedSection } from '@/lib/feedSectionScroll';
import type { InvitationSection } from '@/lib/invitation/sections';
import { replacePageUrl } from '@/lib/overlayHistory';

// ?section=: a section picked in ☰ on another page of the event (useEventPageBar).
export const SECTION_PARAM = 'section';

// How long to wait for the section to be drawn: a link from another page waits for the layout too.
const WAIT_MS = 4000;

function withoutSectionParam(): string {
    const url = new URL(window.location.href);
    url.searchParams.delete(SECTION_PARAM);
    return `${url.pathname}${url.search}${url.hash}`;
}

// A section picked in ☰ (KAN-320): the page scrolls to it where it is. A link with ?section= does the same when the page
// opens, switching Social Feed to the Invitation first.
export function useFeedSectionJump(pageMode: FeedPageMode | null, selectMode: (mode: FeedMode) => void) {
    const linked = useSearchParams().get(SECTION_PARAM);
    const [pending, setPending] = useState<string | null>(linked);
    const stopRef = useRef<(() => void) | null>(null);

    const scrollTo = useCallback((id: string): boolean => {
        stopRef.current?.();
        stopRef.current = scrollToFeedSection(id);
        return stopRef.current !== null;
    }, []);

    useEffect(() => () => stopRef.current?.(), []);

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
            if (scrollTo(pending) || performance.now() - start > WAIT_MS) {
                setPending(null);
                return;
            }
            frame = requestAnimationFrame(attempt);
        };
        frame = requestAnimationFrame(attempt);
        return () => cancelAnimationFrame(frame);
    }, [pageMode, pending, scrollTo, selectMode]);

    return useCallback(
        (section: InvitationSection) => {
            // Social Feed: the effect above switches to the Invitation, then scrolls.
            if (pageMode === 'feed') {
                setPending(section.id);
                return;
            }
            scrollTo(section.id);
        },
        [pageMode, scrollTo],
    );
}
