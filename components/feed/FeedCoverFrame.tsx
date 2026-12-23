'use client';

import type { ReactNode } from 'react';

import { BannerTitle } from '@/components/feed/BannerTitle';
import { PhotoFrame } from '@/components/saveMyDate/invitation/sections/media/PhotoFrame';
import type { FeedCoverFrame as Frame } from '@/hooks/useFeedCoverFrameContext';
import { useFeedCoverFrameView } from '@/hooks/useFeedCoverFrameView';
import type { CoverFrameMedia } from '@/lib/feedThemeFrame';

type FeedCoverFrameProps = {
    frame: Frame;
    coverMedia: CoverFrameMedia | null;
    title: string;
    actions?: ReactNode;
    // Outside edit mode, the host's camera in the empty frame: a link to the cover photo's setting.
    addPhotoHref?: string;
};

// The theme's frame in the cover's place (KAN-329), with the event's cover photo inside and the event's title under
// it, never over the frame's art. Before the event has a cover photo the frame shows empty, to guests too. The session
// and gift buttons sit as on the theme's top illustration.
export function FeedCoverFrame({ frame, coverMedia, title, actions, addPhotoHref }: FeedCoverFrameProps) {
    const view = useFeedCoverFrameView(frame, coverMedia, addPhotoHref);

    return (
        <div className="feed-cover-frame relative w-full pt-3">
            {/* Frame */}
            <PhotoFrame element={view.element} ctx={view.ctx} drawEmpty />

            {/* Buttons */}
            <div className="absolute top-0 right-2 z-20 flex flex-col items-end gap-2 p-3">{actions}</div>

            {/* Title */}
            <BannerTitle title={title} />
        </div>
    );
}
