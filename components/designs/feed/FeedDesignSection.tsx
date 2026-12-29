import type { ComponentType, ReactNode } from 'react';

import { AddedItems } from '@/components/designs/feed/AddedItems';
import { DesignBaby } from '@/components/designs/feed/DesignBaby';
import { DesignContact } from '@/components/designs/feed/DesignContact';
import { DesignCountdown } from '@/components/designs/feed/DesignCountdown';
import { DesignCover } from '@/components/designs/feed/DesignCover';
import { DesignDate } from '@/components/designs/feed/DesignDate';
import { DesignDressCode } from '@/components/designs/feed/DesignDressCode';
import { DesignFaq } from '@/components/designs/feed/DesignFaq';
import { DesignGame } from '@/components/designs/feed/DesignGame';
import { DesignGift } from '@/components/designs/feed/DesignGift';
import { DesignInvitation } from '@/components/designs/feed/DesignInvitation';
import { DesignNames } from '@/components/designs/feed/DesignNames';
import { DesignPeople } from '@/components/designs/feed/DesignPeople';
import { DesignPhoto } from '@/components/designs/feed/DesignPhoto';
import { DesignPhotos } from '@/components/designs/feed/DesignPhotos';
import { DesignPlaces } from '@/components/designs/feed/DesignPlaces';
import { DesignReply } from '@/components/designs/feed/DesignReply';
import { DesignSchedule } from '@/components/designs/feed/DesignSchedule';
import { DesignStay } from '@/components/designs/feed/DesignStay';
import { DesignStory } from '@/components/designs/feed/DesignStory';
import { DesignWishes } from '@/components/designs/feed/DesignWishes';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { designSectionFor, type SavedSectionName } from '@/lib/designs/sectionFor';
import { isHostView } from '@/lib/invitation/listContent';
import type { InvitationSection } from '@/lib/invitation/sections';

// Each takes the kind of saved section that designSectionFor gives it.
const DRAWINGS = {
    cover: DesignCover,
    invitation: DesignInvitation,
    date: DesignDate,
    countdown: DesignCountdown,
    baby: DesignBaby,
    parents: DesignPeople,
    godparents: DesignPeople,
    names: DesignNames,
    couple: DesignPeople,
    sponsors: DesignPeople,
    story: DesignStory,
    schedule: DesignSchedule,
    places: DesignPlaces,
    game: DesignGame,
    photos: DesignPhotos,
    photo: DesignPhoto,
    'dress-code': DesignDressCode,
    wishes: DesignWishes,
    gift: DesignGift,
    stay: DesignStay,
    faq: DesignFaq,
    contact: DesignContact,
    rsvp: DesignReply,
} satisfies Record<SavedSectionName, unknown> as Record<SavedSectionName, ComponentType<FeedDrawing>>;

export type FeedDesignSectionProps = Omit<FeedDrawing, 'section' | 'base' | 'words' | 'isEditing' | 'isHost' | 'plain'> & {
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
    const viewer = { ctx, isEditing: Boolean(ctx.renderText), isHost: isHostView(ctx) };
    return <Drawing section={section} base={base} words={pack.texts[name] ?? {}} plain={plain} {...viewer} {...rest} />;
}
