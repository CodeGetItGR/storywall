import type { ReactNode } from 'react';

import { FEED_SECTION_COLORS } from '@/lib/feedColorControls';
import { feedTextColor, feedTextColorStyle } from '@/lib/feedTextColor';
import type { InvitationSection } from '@/lib/invitation/sections';

type FeedTextColorProps = { section: Pick<InvitationSection, 'type' | 'data'>; children: ReactNode };

// A feed block's text in the host's one colour (KAN-279). It adds no box, so the block lays out as before. While the
// sheet's colour controls are off (lib/feedColorControls.ts), the text follows the page.
export function FeedTextColor({ section, children }: FeedTextColorProps) {
    const style = FEED_SECTION_COLORS ? feedTextColorStyle(feedTextColor(section)) : undefined;
    if (!style) return children;

    return (
        <div className="contents" style={style}>
            {children}
        </div>
    );
}
