
import { BannerTitle } from '@/components/feed/BannerTitle';
import { GraduateTile } from '@/components/feed/graduates/GraduateTile';
import { LoneGraduateInfo } from '@/components/feed/graduates/LoneGraduateInfo';
import { TossedCaps } from '@/components/feed/graduates/TossedCaps';
import { type GraduatePhotoContext, type GraduatePhotoTool, graduateRowLook, graduatesInRows } from '@/lib/feedGraduates';
import type { Graduate } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type GraduatesTopProps = {
    graduates: readonly Graduate[];
    // The event's title, drawn under the photos.
    title: string;
    // The layout's media and theme, to turn each photo into a URL.
    media: GraduatePhotoContext;
    // Edit mode wraps each photo (or its empty place) in the photo tools.
    photoTool?: GraduatePhotoTool;
    // Those tools add a photo too (edit mode); the setup guide's only move one.
    hasCamera?: boolean;
};

// Edit mode's photo tools on a tile: change and delete one above the other in its top-left corner, over the caps and
// clear of the name and of the block's own tools in the top's top-right corner; on a tile without a photo, the camera
// in white a little above the middle, clear of the name.
const PHOTO_TOOLS = [
    '[&_.feed-photo-tools]:right-auto [&_.feed-photo-tools]:bottom-auto [&_.feed-photo-tools]:top-1.5 [&_.feed-photo-tools]:left-1.5 [&_.feed-photo-tools]:gap-1 [&_.feed-photo-tools]:z-20 [&_.feed-photo-tools]:flex-col',
    '[&_.smd-photo-camera]:top-[42%] [&_.smd-photo-camera]:text-white/85 [&_.smd-photo-camera:hover]:text-white',
].join(' ');

// A Graduation event's top (KAN-306): the graduates' photos in the banner's place, in rows of up to three, with two
// caps tossed over the corners and the event's title underneath. Each tile carries only the name; a graduate alone on
// the top has the photo to themselves, with the name, degree and university under it. The ceremony, venue and gift
// buttons live in the date and place row under the top, so nothing on a photo reads as one graduate's.
export function GraduatesTop({ graduates, title, media, photoTool, hasCamera }: GraduatesTopProps) {
    const rows = graduatesInRows(graduates);
    const alone = graduates.length === 1;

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
                                        showName={!alone}
                                        media={media}
                                        photoTool={photoTool}
                                        hasCamera={hasCamera}
                                    />
                                ))}
                            </div>
                        );
                    })}
                </div>

                {/* Caps */}
                <TossedCaps />
            </div>

            {/* Name, degree and university */}
            {alone && <LoneGraduateInfo graduate={graduates[0]} />}

            {/* Title */}
            <BannerTitle title={title} subdued={alone} />
        </div>
    );
}
