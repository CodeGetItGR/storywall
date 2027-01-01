import { photoPlaceStyle, startPhotoPlace } from '@/lib/invitation/fieldPhotoPlace';
import { photoFieldSlot } from '@/lib/invitation/photoSlots';
import type { ImageRef } from '@/lib/invitation/primitives';
import { type RenderContext, resolveImage } from '@/lib/invitation/render';
import type { PhotoPlace } from '@/lib/invitation/sections';

type FamilyPhotoProps = {
    photo: ImageRef | undefined;
    // Where the host moved it to; none until then.
    place: PhotoPlace | undefined;
    // Whose photo it is, as written on the invitation.
    name: string;
    // Where the photo is kept, for the editor's camera.
    sectionId: string;
    path: string;
    ctx: RenderContext;
    // Extra classes for a style's own photo shape (the Graduates styles).
    className?: string;
};

// A person's photo in the theme's photo shape. Without a photo, guests see only
// the name; the editor shows the empty shape with its camera.
export function FamilyPhoto({ photo, place, name, sectionId, path, ctx, className = '' }: FamilyPhotoProps) {
    const src = resolveImage(photo, ctx);
    const camera = ctx.canvasTools?.photo;
    const tools = ctx.canvasTools?.personPhoto;
    if (!src && !camera) return null;

    const slot = photoFieldSlot(sectionId, path);
    const move = src && ctx.canvasTools?.fieldPhoto?.({ slot, src, place: place ?? startPhotoPlace(path) });
    // Outside the shape, so no shape cuts the buttons off; inside it only beside a camera that is drawn there.
    const movesInside = Boolean(camera) && !tools;
    const shape = (
        <div className={['family-photo', className].filter(Boolean).join(' ')}>
            {/* Photo */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {src && <img src={src} alt={name.trim() || ctx.labels.photoAlt} style={photoPlaceStyle(place)} />}
            {/* Move and zoom */}
            {movesInside && move}
            {/* Camera */}
            {camera?.(slot, Boolean(src))}
        </div>
    );
    const drawn =
        move && !movesInside ? (
            <div className="relative">
                {shape}
                {/* Move and zoom, as tall as the photo: without the space under it (invitation.css .family-photo) */}
                <div className="absolute inset-x-0 top-0 bottom-3.5">{move}</div>
            </div>
        ) : (
            shape
        );
    return tools ? tools(slot, Boolean(src), drawn) : drawn;
}
