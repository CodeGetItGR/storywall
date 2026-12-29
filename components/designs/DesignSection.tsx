import type { ReactNode } from 'react';

import { DesignNode } from '@/components/designs/DesignNode';
import type { DesignParts } from '@/components/designs/parts/parts';
import type { DesignGame } from '@/hooks/useDesignGame';
import { useDrawnVersion } from '@/hooks/useDrawnVersion';
import { useNearScreen } from '@/hooks/useNearScreen';
import type { AppPart, DesignSectionName } from '@/lib/designs/contract';
import type { DesignNode as Node, DesignPack } from '@/lib/designs/format';
import { photoArtIn } from '@/lib/designs/photoPlace';
import { REPLY_ID } from '@/lib/designs/runtime/reply';
import { pictureVars } from '@/lib/designs/styles';
import type { DesignedSection, DesignText, DesignValues } from '@/lib/designs/values/types';
import type { RenderContext } from '@/lib/invitation/render';

type DesignSectionProps = {
    pack: DesignPack;
    urls: Readonly<Record<string, string>>;
    name: DesignSectionName;
    // The id it is saved by. None around the app's own drawing of a section, which has it (DesignPlain).
    id?: string;
    // Made with the words of the version that is drawn (useDrawnVersion): another one's would change a text being typed.
    values: DesignValues;
    parts?: DesignParts;
    // The balloon game that runs in it (GameSection).
    game?: DesignGame;
    // The saved section, for the texts a host types in.
    section?: DesignedSection;
    lang: 'el' | 'en';
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
    // What the host added to the section. It goes where the design keeps a place for it, or at the section's end.
    added?: ReactNode;
};

const NO_PARTS: DesignParts = {};

const hasPlaceFor = (part: AppPart, node: Node): boolean =>
    node.marks?.app === part || Boolean(node.children?.some((child) => hasPlaceFor(part, child)));

// One section of the invitation, drawn by the design.
export function DesignSection({ name, id, values, parts = NO_PARTS, game, section, lang, ctx, added, ...latest }: DesignSectionProps) {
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
        end: !hasPlaceFor('extras', node) && added,
    };
    const photos = [values, ...values.items].map(({ photo }) => photo);
    const isTyping = Boolean(section && ctx.renderText);
    const hintOf = ({ path, shown, hint }: DesignText) => (path && !shown.trim() ? (hint ?? ctx.hint?.(section!, path)) : undefined);
    const scene = {
        name,
        pack,
        urls,
        values,
        parts: { extras: () => added, ...parts },
        game,
        section,
        lang,
        ctx,
        isTyping,
        // The editor has hints of its own.
        hintOf: section && ctx.hint && !isTyping ? hintOf : undefined,
        photoArt: photos.some((photo) => photo?.artTools) ? photoArtIn(node, name) : undefined,
        hasPhotoTools: photos.some((photo) => photo?.tools),
        isNear: near,
    };
    // Another version of the design is drawn from the start: changed in place, it would lose what the host chose.
    return <DesignNode key={pack.id} node={node} scene={scene} extra={extra} />;
}
