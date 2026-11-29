import type { ReactNode } from 'react';

import { graduateInitials, graduateNameSize, type GraduatePhotoContext, type GraduateRowLook, graduateTilePhoto } from '@/lib/feedGraduates';
import type { Graduate } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type GraduateTileProps = {
    graduate: Graduate;
    look: GraduateRowLook;
    // How many tiles share the row: the name shrinks to fit a narrow tile.
    rowLength: number;
    // Only a graduate alone on the top shows the university.
    showUniversity: boolean;
    media: GraduatePhotoContext;
    // Edit mode wraps the photo (or its empty place) in the photo tools.
    photoTool?: (graduate: Graduate, photo: ReactNode) => ReactNode;
};

// One graduate on the top: the photo filling the tile (or the initials on a deeper shade of the theme colour, which
// white keeps clear on a pale theme), with the name and the degree over a dark gradient at the bottom. In edit mode
// the photo tools' camera takes the initials' place.
export function GraduateTile({ graduate, look, rowLength, showUniversity, media, photoTool }: GraduateTileProps) {
    const photo = graduateTilePhoto(graduate, media);
    const area = (
        <div className="h-full w-full">
            {photo.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.src} alt={photo.alt} className="block h-full w-full object-cover object-[50%_20%]" />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-[color-mix(in_oklab,var(--color-primary)_62%,black)] pb-6">
                    {!photoTool && (
                        <span className="event-heading alegreya-light text-[44px] leading-none tracking-normal text-white/90">
                            {graduateInitials(graduate.name)}
                        </span>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div data-graduate-tile="" className="relative grid min-w-0 flex-1 overflow-hidden *:col-start-1 *:row-start-1">
            {/* Photo */}
            {photoTool ? photoTool(graduate, area) : area}

            {/* Shade */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(20,16,12,0.78),rgba(20,16,12,0.08)_55%,transparent)]"
            />

            {/* Name and degree */}
            <div className={cn('pointer-events-none absolute inset-x-0 bottom-0 text-white', look.text)}>
                <p
                    className="event-heading m-0 alegreya-light leading-[1.1] tracking-normal text-balance [overflow-wrap:normal] [word-break:normal] text-white"
                    style={{ fontSize: graduateNameSize(graduate.name, rowLength) }}
                >
                    {graduate.name}
                </p>
                {graduate.degree.trim() && (
                    <p className={cn('m-0 mt-1 font-sans leading-tight font-medium tracking-[0.14em] text-white/86 uppercase', look.degree)}>
                        {graduate.degree}
                    </p>
                )}
                {showUniversity && graduate.university.trim() && (
                    <p className="m-0 mt-0.5 font-sans text-[8.5px] leading-tight font-medium tracking-[0.12em] text-white/70 uppercase">
                        {graduate.university}
                    </p>
                )}
            </div>
        </div>
    );
}
