import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

// The Invitation | Social Feed switch over the top of the Invitation's cover on phones; a computer has it in the right
// sidebar (RightContextPanel). It takes no room of its own, so the cover's background starts at the page's top (owner,
// 2026-12-27), and scrolls away with it. Taps beside it reach the cover. It keeps the app's coral where a theme brings its
// own accent.
export function FeedInvitationTopRow({ modeSwitch }: { modeSwitch: ReactNode }) {
    if (!modeSwitch) return null;
    return (
        <div
            className={cn(
                'pointer-events-none absolute inset-x-0 z-10 flex justify-end *:pointer-events-auto',
                // In the plain cover photo's corner, on a theme too (data-feed-banner, FeedCoverBlock).
                'top-0 px-5 pt-6',
                // A theme's own top (frame, art, look) has no rounded photo there: the edge of its band, above the band's
                // own space (feedLayout.css).
                '[.feed-themed_:not(:has([data-feed-banner]))>&]:top-[calc(var(--feed-band-space,0px)*-1)]',
                '[.feed-themed_:not(:has([data-feed-banner]))>&]:px-4 [.feed-themed_:not(:has([data-feed-banner]))>&]:pt-4',
                '[--primary:var(--color-primary)]',
            )}
        >
            {/* Invitation | Social Feed */}
            <div>{modeSwitch}</div>
        </div>
    );
}
