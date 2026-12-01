import type { ReactNode } from 'react';

import { feedTextColor, feedTextColorStyle } from '@/lib/feedTextColor';
import type { InvitationSection } from '@/lib/invitation/sections';

type FeedTextColorProps = { section: Pick<InvitationSection, 'type' | 'data'>; children: ReactNode };

// A feed block's text in the host's one colour (KAN-279). It adds no box, so the block lays out as before.
export function FeedTextColor({ section, children }: FeedTextColorProps) {
    const style = feedTextColorStyle(feedTextColor(section));
    if (!style) return children;

    return (
        <div className="contents" style={style}>
            {children}
        </div>
    );
}
