import { DesignNode } from '@/components/designs/DesignNode';
import type { DesignParts } from '@/components/designs/parts/parts';
import type { DesignGame } from '@/hooks/useDesignGame';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import { useNearScreen } from '@/hooks/useNearScreen';
import type { DesignSectionName } from '@/lib/designs/contract';
import type { DesignPack } from '@/lib/designs/format';
import { REPLY_ID } from '@/lib/designs/runtime/reply';
import { pictureVars } from '@/lib/designs/styles';
import type { DesignedSection, DesignValues } from '@/lib/designs/values/types';
import type { RenderContext } from '@/lib/invitation/render';

type DesignSectionProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    name: DesignSectionName;
    // The id it is saved by.
    id: string;
    // Made with the words of the version that is drawn (useDrawnVersion): another one's would change a text being typed.
    values: DesignValues;
    parts?: DesignParts;
    // The balloon game that runs in it (GameSection).
    game?: DesignGame;
    // The saved section, for the texts a host types in.
    section?: DesignedSection;
    lang: 'el' | 'en';
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
};

const NO_PARTS: DesignParts = {};

// One section of the invitation, drawn by the design.
export function DesignSection({ name, id, values, parts = NO_PARTS, game, section, lang, ctx, ...latest }: DesignSectionProps) {
    const { pack, urls } = useDrawnVersion(latest.pack, latest.urls);
    const node = pack.sections[name];
    const { ref, near } = useNearScreen();
    if (!node) return null;
    // Where the cover's button leads (RsvpLinkPart), unless the design's styles know the section by a name of their own. The
    // focus goes there too, and a screen reader says its heading: without a name it would say every word in it.
    const reply = name === 'rsvp' ? { ...(!node.id && { id: REPLY_ID }), 'aria-label': values.texts.heading?.shown.trim() || undefined } : {};
    // Its pictures load when it is near. Nothing stands around it: styles such as "section + section" count on that.
    const extra = {
        ref,
        style: near ? pictureVars(pack, urls) : undefined,
        attributes: { 'data-dz-section': name, 'data-section-id': id, ...reply },
    };
    const scene = { name, pack, urls, values, parts, game, section, lang, ctx, isTyping: Boolean(section && ctx.renderText), isNear: near };
    // Another version of the design is drawn from the start: changed in place, it would lose what the host chose.
    return <DesignNode key={pack.id} node={node} scene={scene} extra={extra} />;
}
