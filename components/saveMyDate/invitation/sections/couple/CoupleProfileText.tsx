import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import type { RenderContext, TextContrast } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type CoupleProfileTextProps = {
    section: Extract<InvitationSection, { type: 'coupleProfiles' | 'coupleProfilesSimple' }>;
    path: 'partnerA' | 'partnerB';
    partner: { role: string; familyLabel: string; familyNames: string };
    contrast: TextContrast;
    ctx: RenderContext;
    // In the theme's frames the family's names are in its title font, as in the original.
    framed?: boolean;
};

// The lines under a partner's name.
export function CoupleProfileText({ section, path, partner, contrast, ctx, framed = false }: CoupleProfileTextProps) {
    return (
        <>
            <SectionText section={section} path={`${path}.role`} value={partner.role} tag="p" className="couple-profile-role" contrast={contrast} ctx={ctx} />
            <SectionText section={section} path={`${path}.familyLabel`} value={partner.familyLabel} tag="p" className="couple-profile-family-label" contrast={contrast} ctx={ctx} />
            <SectionText section={section} path={`${path}.familyNames`} value={partner.familyNames} tag={framed ? 'h3' : 'p'} className="couple-profile-family-names" contrast={contrast} ctx={ctx} />
        </>
    );
}
