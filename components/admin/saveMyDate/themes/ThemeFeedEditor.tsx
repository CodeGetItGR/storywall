'use client';

import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { coverGraduates } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeFeed } from '@/lib/themeFeed';

type ThemeFeedEditorProps = { feed: ThemeFeed; source: FeedEditSource; onDone: () => void };

// An admin's Save my date theme on a sample feed, in the hosts' edit mode (KAN-280): the invitation's blocks only,
// on the theme's own background. No posts, stories, tab bar or Theme pill; the sample event's own text has no editor here.
export function ThemeFeedEditor({ feed, source, onDone }: ThemeFeedEditorProps) {
    const cover = (isHost: boolean) =>
        function SampleCover(topArt: FeedTopArt | null, coverSection: InvitationSection, coverTop: FeedCoverTop) {
            return (
                <FeedCoverBlock
                    event={feed.event}
                    topArt={topArt}
                    isHost={isHost}
                    wishlist={false}
                    editing={isHost}
                    graduates={coverGraduates(coverSection, { withBlanks: isHost && Boolean(coverTop.graduatePhotoTool) })}
                    graduatesCtx={coverTop.ctx}
                    onAddGraduate={isHost ? coverTop.onAddGraduate : undefined}
                    graduatePhotoTool={isHost ? coverTop.graduatePhotoTool : undefined}
                />
            );
        };

    return (
        <ThemeFeedSurface>
            {/* Invitation blocks */}
            <div className="mx-auto flex w-full flex-col pb-16 lg:max-w-2xl">
                <FeedEditTop
                    event={feed.event}
                    scope="theme"
                    source={source}
                    guest={{ cover: cover(false), rsvp: null }}
                    onDone={onDone}
                    mode="invitation"
                    cover={cover(true)}
                    stories={null}
                    description={null}
                    rsvp={null}
                />
            </div>
        </ThemeFeedSurface>
    );
}
