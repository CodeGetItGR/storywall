import type { ComponentType } from 'react';

import { InvitationElements } from '@/components/saveMyDate/invitation/InvitationElements';
import { CapGraduate } from '@/components/saveMyDate/invitation/sections/family/graduates/CapGraduate';
import { CoverGraduate } from '@/components/saveMyDate/invitation/sections/family/graduates/CoverGraduate';
import { GraduateCards } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateCards';
import type { GraduateProps } from '@/components/saveMyDate/invitation/sections/family/graduates/GraduateName';
import { PlacedStickers } from '@/components/saveMyDate/invitation/sections/family/graduates/PlacedStickers';
import { PlainGraduate } from '@/components/saveMyDate/invitation/sections/family/graduates/PlainGraduate';
import { PolaroidGraduate } from '@/components/saveMyDate/invitation/sections/family/graduates/PolaroidGraduate';
import { StickerGraduate } from '@/components/saveMyDate/invitation/sections/family/graduates/StickerGraduate';
import { SectionText } from '@/components/saveMyDate/invitation/sections/SectionText';
import { cardGraduates, graduateCardContext, graduatesStyleOf, TITLE_STICKERS } from '@/lib/invitation/graduatesStyles';
import type { RenderContext, TextContrast } from '@/lib/invitation/render';
import type { GraduatesStyle, InvitationSection } from '@/lib/invitation/sections';

type GraduatesSectionProps = {
    section: Extract<InvitationSection, { type: 'graduates' }>;
    contrast: TextContrast;
    ctx: RenderContext;
};

// One graduate's card in each of the block's looks.
const GRADUATE_BY_STYLE: Record<GraduatesStyle, ComponentType<GraduateProps>> = {
    plain: PlainGraduate,
    cap: CapGraduate,
    stickers: StickerGraduate,
    polaroids: PolaroidGraduate,
    cover: CoverGraduate,
};

// The graduates (KAN-302, KAN-306): a card per graduate in the look the host picked, swiping sideways. On the feed
// the list is the cover's; the cards are read-only, and only the title edits in place.
export function GraduatesSection({ section, contrast, ctx }: GraduatesSectionProps) {
    const style = graduatesStyleOf(section.data);
    const GraduateItem = GRADUATE_BY_STYLE[style];
    const graduates = cardGraduates(section, ctx);
    const cardCtx = graduateCardContext(ctx);

    return (
        <div className="section-inner">
            <div className={`family-block graduates-block graduates-${style}`}>
                {/* Title */}
                <div className="grad-title">
                    <SectionText section={section} path="title" value={section.data.title} tag="h3" className="family-title" contrast={contrast} ctx={ctx} />
                    {style === 'stickers' && <PlacedStickers stickers={TITLE_STICKERS} labels={ctx.labels} />}
                </div>
                {/* Cards */}
                {graduates.length > 0 && (
                    <GraduateCards label={section.data.title} count={graduates.length}>
                        {graduates.map((graduate, index) => (
                            <div key={graduate.id} data-graduate-card="" className="grad-card-slot flex w-[min(290px,88%)] shrink-0 snap-center">
                                <GraduateItem section={section} graduate={graduate} index={index} ctx={cardCtx} />
                            </div>
                        ))}
                    </GraduateCards>
                )}
            </div>
            {/* Elements */}
            <InvitationElements elements={section.elements} contrast={contrast} ctx={ctx} />
        </div>
    );
}
