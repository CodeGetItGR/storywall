import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type FeedInvitationTopRowProps = {
    // The host's Edit pencil; phones have it in the bar, so it shows on desktop only.
    pencil: ReactNode;
    // The Invitation | Social Feed switch; null on an invitation-only event.
    modeSwitch: ReactNode;
    // The offer to install the app, in the room the switch leaves; it draws nothing when there is none to make.
    install?: ReactNode;
};

// The Invitation's controls, over the top of its cover: the pencil left, then the install offer, the switch right (KAN-344). They take
// no room of their own, so the cover's background starts at the page's top (owner, 2026-12-27), and scroll away with it. Taps between
// them reach the cover. They start at the band's edge, above its own space (feedLayout.css), and keep the app's coral where
// a theme brings its own accent.
export function FeedInvitationTopRow({ pencil, modeSwitch, install }: FeedInvitationTopRowProps) {
    if (!pencil && !modeSwitch && !install) return null;
    return (
        <div
            className={cn(
                'pointer-events-none absolute inset-x-0 top-[calc(var(--feed-band-space,0px)*-1)] z-10 items-center gap-3 *:pointer-events-auto',
                // In the banner's corners; at the edges of a theme's band, which has no rounded photo there.
                'px-5 pt-6 [.feed-themed_&]:px-4 [.feed-themed_&]:pt-4',
                '[--primary:var(--color-primary)]',
                modeSwitch || install ? 'flex' : 'hidden md:flex',
            )}
        >
            {/* Edit */}
            {pencil && (
                <div data-feed-cover-pencil="" className="hidden shrink-0 md:flex">
                    {pencil}
                </div>
            )}
            {/* Install */}
            {install}
            {/* Invitation | Social Feed */}
            {modeSwitch && <div className="ml-auto shrink-0">{modeSwitch}</div>}
        </div>
    );
}
