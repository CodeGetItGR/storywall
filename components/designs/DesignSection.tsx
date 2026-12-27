import { DesignNode } from '@/components/designs/DesignNode';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import { useNearScreen } from '@/hooks/useNearScreen';
import type { DesignPack } from '@/lib/designs/format';
import { pictureVars } from '@/lib/designs/styles';
import { DESIGN_SECTION_OF, type DesignedSection, designValues } from '@/lib/designs/values';
import type { RenderContext } from '@/lib/invitation/render';

type DesignSectionProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    section: DesignedSection;
    lang: 'el' | 'en';
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
};

// One section of the invitation, drawn by the design.
export function DesignSection({ section, lang, ctx, ...latest }: DesignSectionProps) {
    const { pack, urls } = useDrawnVersion(latest.pack, latest.urls);
    const name = DESIGN_SECTION_OF[section.type];
    const node = pack.sections[name];
    const { ref, near } = useNearScreen();
    if (!node) return null;
    const values = designValues(section, pack.texts[name] ?? {}, lang, Boolean(ctx.renderText));
    // Its pictures load when it is near. Nothing stands around it: styles such as "section + section" count on that.
    const extra = {
        ref,
        style: near ? pictureVars(pack, urls) : undefined,
        attributes: { 'data-dz-section': name, 'data-section-id': section.id },
    };
    // Another version of the design is drawn from the start: changed in place, it would lose what the host chose.
    return <DesignNode key={pack.id} node={node} scene={{ pack, urls, section, values, lang, ctx }} extra={extra} />;
}
