'use client';

import { useCallback } from 'react';

import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { LazyFeedEditTop } from '@/components/feed/edit/LazyFeedEditTop';
import { InvitationFooter } from '@/components/feed/InvitationFooter';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import { VisitorGuideButton } from '@/components/feed/visitor/VisitorGuideButton';
import { type TrialKept, VisitorKeptNote } from '@/components/feed/visitor/VisitorKeptNote';
import { VisitorPublishButton } from '@/components/feed/visitor/VisitorPublishButton';
import { InvitationEditorLoading } from '@/components/saveMyDate/editor/InvitationEditorStatus';
import { useAuth } from '@/hooks/useAuth';
import { useFeedPageThemeOverride } from '@/hooks/useFeedPageTheme';
import { useSaveToAccount } from '@/hooks/useSaveToAccount';
import { useTrialWizard } from '@/hooks/useTrialWizard';
import { useVisitorEditSource } from '@/hooks/useVisitorEditSource';
import type { VisitorTrial } from '@/hooks/useVisitorTrial';
import { feedColumnClass } from '@/lib/feedColumn';
import { coverGraduates } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type VisitorEditorProps = {
    trial: VisitorTrial;
    // The setup guide again; absent: the event type has none.
    guide?: { open: () => void; openPlaces: () => void };
    onPublish: () => void;
};

// The hosts' edit mode on a visitor's invitation, on the design's own background: it saves by itself, and Publish takes the
// place of Save. An admin has no Publish, and is told so: events they make go through the admin's own screens.
export function VisitorEditor({ trial, guide, onPublish }: VisitorEditorProps) {
    const { isAuthenticated, user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const account = useSaveToAccount(trial);
    const { isOpen: isPublishing } = useTrialWizard(trial.id);
    const source = useVisitorEditSource(trial, guide?.openPlaces);
    const page = useFeedPageThemeOverride(trial.event.id);
    const cover = (isHost: boolean) =>
        function VisitorCover(topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) {
            return (
                <FeedCoverBlock
                    event={trial.event}
                    topArt={topArt}
                    isHost={isHost}
                    wishlist={false}
                    buttons={false}
                    editing={isHost}
                    graduates={coverGraduates(coverSection, { withBlanks: isHost && Boolean(coverTop.graduatePhotoTool) })}
                    graduatesCtx={coverTop.ctx}
                    onAddGraduate={isHost ? coverTop.onAddGraduate : undefined}
                    graduatePhotoTool={isHost ? coverTop.graduatePhotoTool : undefined}
                />
            );
        };
    // There is no page to go back to.
    const stay = useCallback(() => {}, []);
    const signedOutKept: TrialKept = trial.remembered ? 'browser' : 'page';
    const signedInKept: TrialKept | null = isAdmin ? 'admin' : trial.owned ? 'account' : null;
    const above = (
        <>
            {/* Kept for, and refusals */}
            <VisitorKeptNote kept={isAuthenticated ? signedInKept : signedOutKept} account={account} error={trial.error} />
            {/* Setup guide */}
            {guide && <VisitorGuideButton onOpen={guide.open} />}
        </>
    );

    return (
        <ThemeFeedSurface page={page}>
            <div className={cn(feedColumnClass(true), 'min-h-dvh pb-24')}>
                {/* Invitation */}
                <LazyFeedEditTop
                    fallback={
                        <>
                            {above}
                            <InvitationEditorLoading light />
                        </>
                    }
                    above={above}
                    tourWaits={isPublishing}
                    event={trial.event}
                    scope="visitor"
                    source={source}
                    guest={{ cover: cover(false), rsvp: null }}
                    onDone={stay}
                    rowAction={isAdmin ? undefined : <VisitorPublishButton flush={trial.flush} onPublish={onPublish} />}
                    cover={cover(true)}
                    rsvp={null}
                    endLine={<InvitationFooter />}
                />
            </div>
        </ThemeFeedSurface>
    );
}
