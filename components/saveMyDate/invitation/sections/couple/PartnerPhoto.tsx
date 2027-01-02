import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { PhotoFrame } from '@/components/saveMyDate/invitation/sections/media/PhotoFrame';
import type { CanvasTools } from '@/lib/invitation/canvasTools';
import { isHostView } from '@/lib/invitation/listContent';
import { type FramedPath, framedPerson, partnerFrameElement } from '@/lib/invitation/partnerFrame';
import { photoFieldSlot } from '@/lib/invitation/photoSlots';
import { type RenderContext, resolveImage } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type PartnerPhotoProps = {
    section: Extract<InvitationSection, { type: 'coupleProfiles' | 'parentsPhoto' }>;
    path: FramedPath;
    ctx: RenderContext;
};

// The bride's, the groom's or a parent's photo: in the theme's frame on a new event's invitation, empty for the host until there is a
// photo; in the theme's photo shape everywhere else.
export function PartnerPhoto({ section, path, ctx }: PartnerPhotoProps) {
    const { photo, photoPlace, name } = framedPerson(section, path);
    const element = partnerFrameElement(section, path, ctx);
    if (!element) return <FamilyPhoto photo={photo} place={photoPlace} name={name} sectionId={section.id} path={`${path}.photo`} ctx={ctx} />;

    const slot = photoFieldSlot(section.id, `${path}.photo`);
    const { photo: camera, fieldPhoto, personPhoto } = ctx.canvasTools ?? {};
    const src = resolveImage(photo, ctx);
    // The frame's camera fills the person's own photo, and its tools move that one.
    const canvasTools: CanvasTools = {
        photo: camera && ((_, hasPhoto) => camera(slot, hasPhoto)),
        framePhoto: fieldPhoto && src ? (place) => fieldPhoto({ slot, src, place }) : undefined,
    };
    const framed = { ...ctx, canvasTools };
    const frame = <PhotoFrame element={element} ctx={framed} alt={name.trim() || ctx.labels.photoAlt} drawEmpty={isHostView(ctx)} />;
    return personPhoto ? personPhoto(slot, Boolean(photo), frame) : frame;
}
