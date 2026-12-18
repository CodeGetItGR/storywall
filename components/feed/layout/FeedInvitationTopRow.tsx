import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type FeedInvitationTopRowProps = {
    // The host's Edit pencil; phones have it in the bar, so it shows on desktop only.
    pencil: ReactNode;
    // The Invitation | Social Feed switch; null on an invitation-only event.
    modeSwitch: ReactNode;
};

// KAN-344: the Invitation view's top row, above the cover: the pencil left, the switch right. It scrolls away with the page.
export function FeedInvitationTopRow({ pencil, modeSwitch }: FeedInvitationTopRowProps) {
    if (!pencil && !modeSwitch) return null;
    return (
        // Only the desktop pencil: phones get no empty strip.
        <div className={cn('relative z-10 items-center gap-3 px-4 pt-4 pb-2', modeSwitch ? 'flex' : 'hidden md:flex')}>
            {/* Edit */}
            {pencil && <div className="hidden md:flex">{pencil}</div>}
            {/* Invitation | Social Feed */}
            {modeSwitch && <div className="ml-auto">{modeSwitch}</div>}
        </div>
    );
}
