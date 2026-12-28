import type { ComponentType, ReactNode } from 'react';

import { AddedItems } from '@/components/designs/feed/AddedItems';
import { DesignCountdown } from '@/components/designs/feed/DesignCountdown';
import { DesignCover } from '@/components/designs/feed/DesignCover';
import { DesignGame } from '@/components/designs/feed/DesignGame';
import { DesignGift } from '@/components/designs/feed/DesignGift';
import { DesignInvitation } from '@/components/designs/feed/DesignInvitation';
import { DesignPeople } from '@/components/designs/feed/DesignPeople';
import { DesignPhotos } from '@/components/designs/feed/DesignPhotos';
import { DesignPlaces } from '@/components/designs/feed/DesignPlaces';
import { DesignReply } from '@/components/designs/feed/DesignReply';
import { DesignSchedule } from '@/components/designs/feed/DesignSchedule';
import { DesignWishes } from '@/components/designs/feed/DesignWishes';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import type { DesignSectionName } from '@/lib/designs/contract';
import { designSectionFor } from '@/lib/designs/sectionFor';
import type { InvitationSection } from '@/lib/invitation/sections';

// Each takes the kind of saved section that designSectionFor gives it.
const DRAWINGS = {
    cover: DesignCover,
    invitation: DesignInvitation,
    countdown: DesignCountdown,
    parents: DesignPeople,
    godparents: DesignPeople,
    schedule: DesignSchedule,
    places: DesignPlaces,
    game: DesignGame,
    photos: DesignPhotos,
    wishes: DesignWishes,
    gift: DesignGift,
    rsvp: DesignReply,
} as Record<DesignSectionName, ComponentType<FeedDrawing>>;

export type FeedDesignSectionProps = Omit<FeedDrawing, 'section' | 'base' | 'words' | 'isEditing' | 'plain'> & {
    section: InvitationSection;
    pack: FeedDrawing['base']['pack'];
    urls: FeedDrawing['base']['urls'];
    lang: 'el' | 'en';
    plain: ReactNode;
};

// One saved section of the invitation: as the design draws it, or as the app does where the design has no look for it.
export function FeedDesignSection({ section, pack, urls, lang, plain, ctx, ...rest }: FeedDesignSectionProps) {
    const name = designSectionFor(section);
    if (!name || !pack.sections[name]) return plain;
    const Drawing = DRAWINGS[name];
    const added = section.elements.length > 0 && <AddedItems elements={section.elements} ctx={ctx} />;
    const base = { pack, urls, name, id: section.id, section, lang, ctx, added };
    return (
        <Drawing section={section} base={base} words={pack.texts[name] ?? {}} ctx={ctx} isEditing={Boolean(ctx.renderText)} plain={plain} {...rest} />
    );
}
