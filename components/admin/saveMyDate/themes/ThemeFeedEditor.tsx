'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { ThemeDesignAside } from '@/components/admin/saveMyDate/themes/design/ThemeDesignAside';
import { ThemeFeedSurface } from '@/components/admin/saveMyDate/themes/ThemeFeedSurface';
import { FEED_EDIT_ROW_BUTTON } from '@/components/feed/edit/FeedEditRow';
import { type FeedEditAside, FeedEditTop } from '@/components/feed/edit/FeedEditTop';
import { FeedCoverBlock } from '@/components/feed/layout/FeedCoverBlock';
import type { FeedCoverTop } from '@/components/feed/layout/FeedTopFrame';
import type { AdminInvitationThemeDto } from '@/lib/adminInvitationThemes';
import { feedColumnClass } from '@/lib/feedColumn';
import type { FeedEditSource } from '@/lib/feedEditSource';
import { coverGraduates } from '@/lib/feedGraduates';
import type { FeedTopArt } from '@/lib/feedTopArt';
import type { InvitationSection } from '@/lib/invitation/sections';
import type { ThemeFeed } from '@/lib/themeFeed';
import { cn } from '@/lib/utils';

type ThemeFeedEditorProps = {
    theme: Pick<AdminInvitationThemeDto, 'name' | 'status' | 'eventType'>;
    feed: ThemeFeed;
    source: FeedEditSource;
    onDone: () => void;
};

// An admin's Save my date theme on a sample feed, in the hosts' edit mode (KAN-280): the invitation's blocks only,
// on the theme's own background, with the theme's design at the side. No posts, stories, tab bar or Theme pill; the
// sample event's own text has no editor here.
export function ThemeFeedEditor({ theme, feed, source, onDone }: ThemeFeedEditorProps) {
    const t = useTranslations('AdminPage.invitationThemes.design');
    const [designOpen, setDesignOpen] = useState(false);
    const openDesign = useCallback(() => setDesignOpen(true), []);
    const closeDesign = useCallback(() => setDesignOpen(false), []);
    const { name, status, eventType } = theme;
    const design = useCallback(
        ({ session, ...edit }: FeedEditAside) =>
            session.content && (
                <ThemeDesignAside
                    {...edit}
                    session={session}
                    content={session.content}
                    eventType={eventType}
                    name={name}
                    status={status}
                    open={designOpen}
                    onClose={closeDesign}
                />
            ),
        [closeDesign, designOpen, eventType, name, status],
    );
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
            {/* Invitation blocks, beside the design panel while it's there */}
            <div className="lg:has-data-theme-design:pr-85">
                <div className={cn(feedColumnClass(true), 'pb-24')}>
                    <FeedEditTop
                        event={feed.event}
                        scope="theme"
                        source={source}
                        aside={design}
                        rowAction={
                            <button type="button" onClick={openDesign} className={cn(FEED_EDIT_ROW_BUTTON, 'lg:hidden')}>
                                {t('open')}
                            </button>
                        }
                        guest={{ cover: cover(false), rsvp: null }}
                        onDone={onDone}
                        cover={cover(true)}
                        rsvp={null}
                    />
                </div>
            </div>
        </ThemeFeedSurface>
    );
}
