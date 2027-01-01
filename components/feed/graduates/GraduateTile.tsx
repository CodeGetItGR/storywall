import {
    graduateInitials,
    graduateNameSize,
    type GraduatePhotoContext,
    type GraduatePhotoTool,
    type GraduateRowLook,
    graduateTilePhoto,
} from '@/lib/feedGraduates';
import type { Graduate } from '@/lib/invitation/sections';
import { cn } from '@/lib/utils';

type GraduateTileProps = {
    graduate: Graduate;
    look: GraduateRowLook;
    // How many tiles share the row: the name shrinks to fit a narrow tile.
    rowLength: number;
    // A graduate alone on the top has the name under the photo instead.
    showName: boolean;
    media: GraduatePhotoContext;
    // Edit mode wraps the photo (or its empty place) in the photo tools.
    photoTool?: GraduatePhotoTool;
    // Those tools put a camera in an empty place, where the initials would be.
    hasCamera?: boolean;
};

// One graduate on the top: the photo filling the tile (or the initials on a deeper shade of the theme colour, which
// white keeps clear on a pale theme), with the name over a dark gradient at the bottom, in two lines at most. The degree
// and university are a tap away, in the Graduates sheet. In edit mode the photo tools' camera takes the initials' place.
export function GraduateTile({ graduate, look, rowLength, showName, media, photoTool, hasCamera = Boolean(photoTool) }: GraduateTileProps) {
    const photo = graduateTilePhoto(graduate, media);
    const area = (
        <div className="h-full w-full overflow-hidden">
            {photo.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.src} alt={photo.alt} style={photo.style} className="block h-full w-full object-cover object-[50%_20%]" />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-[color-mix(in_oklab,var(--color-primary)_62%,black)] pb-6">
                    {!hasCamera && (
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
            {photoTool ? photoTool(graduate, area, photo.src) : area}

            {/* Shade and name */}
            {showName && (
                <>
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(20,16,12,0.7),rgba(20,16,12,0.05)_42%,transparent)]"
                    />
                    {/* The space around the name is on its wrapper: inside the two-line limit it would show the third line. */}
                    <div className={cn('pointer-events-none absolute inset-x-0 bottom-0', look.text)}>
                        <p
                            data-text-path={`graduates.${graduate.id}.name`}
                            className="event-heading m-0 line-clamp-2 alegreya-light leading-[1.1] tracking-normal text-balance [overflow-wrap:normal] [word-break:normal] text-white"
                            style={{ fontSize: graduateNameSize(graduate.name, rowLength) }}
                        >
                            {graduate.name}
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}
