import { type PhotoFrameElement, resolveFrameArt } from '@/lib/invitation/photoFrame';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

// The theme's frame around one of the couple's photos, on a new event's invitation; null when the theme has none for
// it, or outside that look.
export function partnerFrameElement(
    section: Extract<InvitationSection, { type: 'coupleProfiles' }>,
    path: 'partnerA' | 'partnerB',
    ctx: RenderContext,
): PhotoFrameElement | null {
    const { frame, photo } = section.data[path];
    if (!ctx.themeLook || !frame) return null;
    const element: PhotoFrameElement = {
        id: `${section.id}-${path}`,
        kind: 'photoFrame',
        ...frame,
        photo,
        imageX: 50,
        imageY: 50,
        zoom: 1,
        imageWidth: 0,
        imageHeight: 0,
    };
    return resolveFrameArt(element, ctx) ? element : null;
}

// Both partners' photos in frames: each gets a row of its own on a phone.
export function framesCouple(section: Extract<InvitationSection, { type: 'coupleProfiles' }>, ctx: RenderContext): boolean {
    return partnerFrameElement(section, 'partnerA', ctx) !== null || partnerFrameElement(section, 'partnerB', ctx) !== null;
}
