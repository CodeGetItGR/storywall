import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import { showsText } from '@/lib/invitation/listContent';
import type { RenderContext, TextContrast } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type CoupleProfileTextProps = {
    section: Extract<InvitationSection, { type: 'coupleProfiles' | 'coupleProfilesSimple' }>;
    path: 'partnerA' | 'partnerB';
    partner: { name: string; role: string; familyLabel: string; familyNames: string };
    contrast: TextContrast;
    ctx: RenderContext;
    // In the theme's frames the family's names are in its title font, as in the original.
    framed?: boolean;
    nameClassName?: string;
};

// Who a partner is: bride or groom, the name under it, then the family. Guests see the family's heading only with names under it.
export function CoupleProfileText({ section, path, partner, contrast, ctx, framed = false, nameClassName }: CoupleProfileTextProps) {
    const familyLabel = showsText(partner.familyNames, ctx) ? partner.familyLabel : '';

    return (
        <>
            <SectionText section={section} path={`${path}.role`} value={partner.role} tag="p" className="couple-profile-role" contrast={contrast} ctx={ctx} />
            <SectionText section={section} path={`${path}.name`} value={partner.name} tag="h2" className={nameClassName} contrast={contrast} ctx={ctx} />
            <SectionText section={section} path={`${path}.familyLabel`} value={familyLabel} tag="p" className="couple-profile-family-label" contrast={contrast} ctx={ctx} />
            <SectionText section={section} path={`${path}.familyNames`} value={partner.familyNames} tag={framed ? 'h3' : 'p'} className="couple-profile-family-names" contrast={contrast} ctx={ctx} />
        </>
    );
}
