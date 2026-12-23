import { FamilyPhoto } from '@/components/saveMyDate/invitation/sections/family/FamilyPhoto';
import { PhotoFrame } from '@/components/saveMyDate/invitation/sections/media/PhotoFrame';
import { isHostView } from '@/lib/invitation/listContent';
import { type FramedPath, framedPerson, partnerFrameElement } from '@/lib/invitation/partnerFrame';
import { photoFieldSlot } from '@/lib/invitation/photoSlots';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type PartnerPhotoProps = {
    section: Extract<InvitationSection, { type: 'coupleProfiles' | 'parentsPhoto' }>;
    path: FramedPath;
    ctx: RenderContext;
};

// The bride's, the groom's or a parent's photo: in the theme's frame on a new event's invitation, empty for the host until there is a
// photo; in the theme's photo shape everywhere else.
export function PartnerPhoto({ section, path, ctx }: PartnerPhotoProps) {
    const { photo, name } = framedPerson(section, path);
    const element = partnerFrameElement(section, path, ctx);
    if (!element) return <FamilyPhoto photo={photo} name={name} sectionId={section.id} path={`${path}.photo`} ctx={ctx} />;

    const slot = photoFieldSlot(section.id, `${path}.photo`);
    const { photo: camera, personPhoto } = ctx.canvasTools ?? {};
    // The frame's camera fills the person's own photo.
    const framed = { ...ctx, canvasTools: camera && { photo: (_: unknown, hasPhoto: boolean) => camera(slot, hasPhoto) } };
    const frame = <PhotoFrame element={element} ctx={framed} alt={name.trim() || ctx.labels.photoAlt} drawEmpty={isHostView(ctx)} />;
    return personPhoto ? personPhoto(slot, Boolean(photo), frame) : frame;
}
