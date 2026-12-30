'use client';

import { EventThemeSurface } from '@/components/event/EventThemeScope';
import { PublicFeedContent } from '@/components/publicFeed/PublicFeedContent';
import { usePublicFeedView } from '@/hooks/usePublicFeedView';
import type { PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import { publicFeedEventId } from '@/lib/publicFeed';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

type PublicFeedPageProps = {
    token: string;
    feed: PublicFeedDto;
    resolution: QrLinkResolutionDto;
    inviteToken: string | null;
    // The demo's page only (usePublicFeedView).
    demoJoinHref?: string;
};

// The join link's feed once it has loaded (KAN-246): the member feed's pieces as a guest with no account, on the
// event's theme.
export function PublicFeedPage(props: PublicFeedPageProps) {
    return (
        <SignedOutEventProvider>
            <EventThemeSurface eventId={publicFeedEventId(props.token)} theme={props.feed.wallTheme}>
                <div className="min-h-svh">
                    <PublicFeedView {...props} />
                </div>
            </EventThemeSurface>
        </SignedOutEventProvider>
    );
}

// Inside the theme surface, so the feed's own background reaches it.
function PublicFeedView(props: PublicFeedPageProps) {
    return <PublicFeedContent view={usePublicFeedView(props)} />;
}
