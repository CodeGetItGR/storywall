import { type ReactNode, useMemo } from 'react';

import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { FeedCoverLookContext } from '@/hooks/useFeedCoverLookContext';
import { feedCoverLook } from '@/lib/feedCoverLook';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type FeedThemedCoverProps = { section: InvitationSection; ctx: RenderContext; children: ReactNode };

// The cover on a new event's invitation: the title as the theme writes it, between the theme's own pictures. Anywhere
// else, the cover alone.
export function FeedThemedCover({ section, ctx, children }: FeedThemedCoverProps) {
    const look = useMemo(() => feedCoverLook(section, ctx), [section, ctx]);

    return (
        <FeedCoverLookContext.Provider value={look}>
            {/* Pictures above */}
            {look && <InvitationElements elements={look.above} contrast="normal" ctx={ctx} />}

            {/* Photo and title */}
            {children}

            {/* Pictures below */}
            {look && <InvitationElements elements={look.below} contrast="normal" ctx={ctx} />}
        </FeedCoverLookContext.Provider>
    );
}
