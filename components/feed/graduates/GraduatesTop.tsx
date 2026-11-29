import type { ReactNode } from 'react';

import { BannerTitle } from '@/components/feed/BannerTitle';
import { GraduateTile } from '@/components/feed/graduates/GraduateTile';
import { TossedCaps } from '@/components/feed/graduates/TossedCaps';
import { type GraduatePhotoContext, graduateRowLook, graduatesInRows } from '@/lib/feedGraduates';
import type { Graduate } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type GraduatesTopProps = {
    graduates: readonly Graduate[];
    // The event's title, drawn under the photos.
    title: string;
    // The layout's media and theme, to turn each photo into a URL.
    media: GraduatePhotoContext;
    // The session and gift buttons, where the banner has them.
    actions?: ReactNode;
    // The Invitation | Social Feed pill sits under the top: the title leaves it room.
    clearPill?: boolean;
    // Edit mode wraps each photo (or its empty place) in the photo tools.
    photoTool?: (graduate: Graduate, photo: ReactNode) => ReactNode;
};

// Edit mode's photo tools on a tile: change and delete one above the other in its top-left corner, over the caps and
// clear of the name and of the block's own tools in the top's top-right corner; on a tile without a photo, the camera
// in white a little above the middle, clear of the name.
const PHOTO_TOOLS = [
    '[&_.feed-photo-tools]:right-auto [&_.feed-photo-tools]:bottom-auto [&_.feed-photo-tools]:top-2.5 [&_.feed-photo-tools]:left-2.5 [&_.feed-photo-tools]:z-20 [&_.feed-photo-tools]:flex-col',
    '[&_.smd-photo-camera]:top-[42%] [&_.smd-photo-camera]:text-white/85 [&_.smd-photo-camera:hover]:text-white',
].join(' ');

// A Graduation event's top (KAN-306): the graduates' photos in the banner's place, in rows of up to three, with two
// caps tossed over the corners and the event's title underneath.
export function GraduatesTop({ graduates, title, media, actions, clearPill = false, photoTool }: GraduatesTopProps) {
    const rows = graduatesInRows(graduates);
    const showUniversity = graduates.length === 1;

    return (
        <div className={cn('graduates-top relative w-full px-2', photoTool && PHOTO_TOOLS)}>
            <div className="relative isolate overflow-hidden rounded-[1.5rem]">
                {/* Tiles */}
                <div className="flex flex-col gap-[3px]">
                    {rows.map((row) => {
                        const look = graduateRowLook(row.length, rows.length);
                        return (
                            <div key={row[0].id} data-graduates-row="" className={cn('flex w-full gap-[3px]', look.height)}>
                                {row.map((graduate) => (
                                    <GraduateTile
                                        key={graduate.id}
                                        graduate={graduate}
                                        look={look}
                                        rowLength={row.length}
                                        showUniversity={showUniversity}
                                        media={media}
                                        photoTool={photoTool}
                                    />
                                ))}
                            </div>
                        );
                    })}
                </div>

                {/* Caps */}
                <TossedCaps besideActions={Boolean(actions)} />

                {/* Actions */}
                <div className="absolute inset-y-0 right-0 z-20 flex flex-col justify-between p-3">
                    <div className="flex h-full flex-col items-end justify-between gap-2">{actions}</div>
                </div>
            </div>

            {/* Title */}
            <BannerTitle title={title} clearPill={clearPill} />
        </div>
    );
}
