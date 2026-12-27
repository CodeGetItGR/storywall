'use client';

import { useEffect, useRef } from 'react';

import { useMobileChromeActions } from '@/providers/MobileChromeProvider';

const FEED_SCROLL_HIDE_REASON = 'feed-scroll';

// The phone bar, the feed's own one too, hides while the page scrolls down and comes back on the way up (owner,
// 2026-12-27). A change of `resetKey` shows it again.
export function useHideMobileTabBarOnScroll(resetKey: boolean) {
    const { hideMobileTabBar, showMobileTabBar } = useMobileChromeActions();
    const previousScrollTopRef = useRef(0);

    useEffect(() => {
        const scrollContainer = document.querySelector('main');
        if (!(scrollContainer instanceof HTMLElement)) return;

        const updateVisibility = () => {
            const currentScrollTop = scrollContainer.scrollTop;
            const scrollDelta = currentScrollTop - previousScrollTopRef.current;

            previousScrollTopRef.current = currentScrollTop;

            if (currentScrollTop <= 0) {
                showMobileTabBar(FEED_SCROLL_HIDE_REASON);
                return;
            }

            if (scrollDelta > 0) {
                hideMobileTabBar(FEED_SCROLL_HIDE_REASON);
                return;
            }

            if (scrollDelta < 0) {
                showMobileTabBar(FEED_SCROLL_HIDE_REASON);
            }
        };

        previousScrollTopRef.current = scrollContainer.scrollTop;
        updateVisibility();
        scrollContainer.addEventListener('scroll', updateVisibility, { passive: true });

        return () => {
            scrollContainer.removeEventListener('scroll', updateVisibility);
            showMobileTabBar(FEED_SCROLL_HIDE_REASON);
        };
    }, [resetKey, hideMobileTabBar, showMobileTabBar]);
}
