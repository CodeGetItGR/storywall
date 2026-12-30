'use client';

import { DemoBanner } from '@/components/demo/DemoBanner';
import { FeedPageSkeleton } from '@/components/feed/FeedPageSkeleton';
import { PublicFeedPage } from '@/components/publicFeed/PublicFeedPage';
import { useDemoGuestInvitation } from '@/hooks/useDemoGuestInvitation';

// The demo event's designed invitation as a guest without an account sees it: the same page as /q/{token}/feed. Nothing is
// sent, and its locks lead to the demo's own invite page.
export function DemoInvitationPage() {
    const page = useDemoGuestInvitation();

    return (
        <div className="h-full overflow-y-auto overscroll-contain">
            {/* Demo notice */}
            <DemoBanner />
            {/* Invitation */}
            {page ? <PublicFeedPage {...page} /> : <FeedPageSkeleton header="hidden" />}
        </div>
    );
}
