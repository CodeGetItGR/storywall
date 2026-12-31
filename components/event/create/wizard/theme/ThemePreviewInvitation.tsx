'use client';

import { type ReactNode, useCallback } from 'react';

import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { useThemePreviewInvitation } from '@/hooks/useThemePreviewInvitation';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { feedColumnClass } from '@/lib/feedColumn';
import { coverGraduates } from '@/lib/feedGraduates';
import type { FeedLayoutView } from '@/lib/feedLayout';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';
import { FeedEditorFlagProvider } from '@/providers/FeedEditorFlagProvider';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

type Props = {
    event: EventDetailResponseDto;
    layout: FeedLayoutView;
    // The line the invitation ends with (InvitationFooter); left out while picking a theme.
    endLine?: ReactNode;
};

// The theme's invitation on the sample event, as a guest sees the feed's: no host tools, nothing editable (KAN-345).
// The signed-out event context keeps every host piece away; the flag draws the feed's invitation look.
export function ThemePreviewInvitation(props: Props) {
    return (
        <SignedOutEventProvider>
            <FeedEditorFlagProvider enabled>
                <PreviewBody {...props} />
            </FeedEditorFlagProvider>
        </SignedOutEventProvider>
    );
}

function PreviewBody({ event, layout, endLine }: Props) {
    const { view, page, coverEvent } = useThemePreviewInvitation(event, layout);

    // The guest's cover, as the admin's sample feed draws it. No round buttons: they open the event's pages, which the
    // sample event doesn't have.
    const cover = useCallback(
        (topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) => (
            <FeedCoverBlock
                event={coverEvent}
                topArt={topArt}
                isHost={false}
                wishlist={false}
                buttons={false}
                graduates={coverGraduates(coverSection)}
                graduatesCtx={coverTop.ctx}
            />
        ),
        [coverEvent],
    );

    return (
        <ThemeFeedSurface page={page}>
            {/* Invitation */}
            <div className={cn(feedColumnClass(true), 'pb-16')}>
                <FeedLookTop view={view} mode="invitation" cover={cover} stories={null} rsvp={null} endLine={endLine} />
            </div>
        </ThemeFeedSurface>
    );
}
