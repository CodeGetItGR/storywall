import { isHostView } from '@/lib/invitation/listContent';
import { type PhotoFrameElement, resolveFrameArt } from '@/lib/invitation/photoFrame';
import type { ImageRef } from '@/lib/invitation/primitives';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection, PartnerFrame } from '@/lib/invitation/sections';

type FramedSection = Extract<InvitationSection, { type: 'coupleProfiles' | 'parentsPhoto' }>;
export type FramedPath = 'partnerA' | 'partnerB' | 'parentA' | 'parentB';

// The person a framed photo is of: one of the couple, or a baptism's parent.
export function framedPerson(section: FramedSection, path: FramedPath): { name: string; photo?: ImageRef; frame?: PartnerFrame } {
    const people = section.type === 'coupleProfiles' ? { a: section.data.partnerA, b: section.data.partnerB } : { a: section.data.parentA, b: section.data.parentB };
    return path.endsWith('A') ? people.a : people.b;
}

// The theme's frame around one of the couple's or the parents' photos, on a new event's invitation; null when the theme has none for
// it, or outside that look.
export function partnerFrameElement(
    section: FramedSection,
    path: FramedPath,
    ctx: RenderContext,
): PhotoFrameElement | null {
    const { frame, photo } = framedPerson(section, path);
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

// Photos in frames: each gets a row of its own on a phone. For guests only once there is a photo; the host sees the empty
// frames.
export function framesPeople(section: FramedSection, ctx: RenderContext): boolean {
    const paths = section.type === 'coupleProfiles' ? (['partnerA', 'partnerB'] as const) : (['parentA', 'parentB'] as const);
    return paths.some((path) => partnerFrameElement(section, path, ctx) !== null && (isHostView(ctx) || Boolean(framedPerson(section, path).photo)));
}
