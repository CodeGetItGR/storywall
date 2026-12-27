import type { ComponentType } from 'react';

import { ContactForm } from '@/components/feed/setup/extras/ContactForm';
import { CoupleForm } from '@/components/feed/setup/extras/CoupleForm';
import { DressCodeForm } from '@/components/feed/setup/extras/DressCodeForm';
import { GalleryForm } from '@/components/feed/setup/extras/GalleryForm';
import { GiftForm } from '@/components/feed/setup/extras/GiftForm';
import { FaqForm, StayForm } from '@/components/feed/setup/extras/ListForm';
import { ParentsForm } from '@/components/feed/setup/extras/ParentsForm';
import { GodparentsForm, SponsorsForm } from '@/components/feed/setup/extras/PeopleForm';
import { SetupRsvpForm } from '@/components/feed/setup/extras/RsvpForm';
import { StoryForm } from '@/components/feed/setup/extras/StoryForm';
import type { SetupExtraId } from '@/lib/invitationSetup/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

type SetupExtra = {
    icon: string;
    // null: its tile only adds it and takes it off.
    Form: ComponentType<SetupFormProps> | null;
};

const section = (name: string) => `/icons/sections/${name}.svg`;
const tool = (name: string) => `/icons/modules/${name}.svg`;

// What each extra of the setup wizard draws: its icon, and the form its tile opens. An event type with an extra of its
// own adds its form here (lib/invitationSetup/config).
export const SETUP_EXTRAS: Record<SetupExtraId, SetupExtra> = {
    rsvp: { icon: section('invitation'), Form: SetupRsvpForm },
    program: { icon: section('program'), Form: null },
    contact: { icon: section('contact'), Form: ContactForm },
    couple: { icon: section('coupleProfiles'), Form: CoupleForm },
    parents: { icon: section('parentsPhoto'), Form: ParentsForm },
    sponsors: { icon: section('weddingSponsors'), Form: SponsorsForm },
    godparents: { icon: section('godparents'), Form: GodparentsForm },
    stay: { icon: section('accommodation'), Form: StayForm },
    gift: { icon: section('gift'), Form: GiftForm },
    dressCode: { icon: section('dressCode'), Form: DressCodeForm },
    story: { icon: section('ourStoryProposal'), Form: StoryForm },
    gallery: { icon: section('gallery'), Form: GalleryForm },
    faq: { icon: section('faq'), Form: FaqForm },
    wishbook: { icon: tool('wishbook'), Form: null },
    playlist: { icon: tool('playlist'), Form: null },
    heOrShe: { icon: tool('he_or_she'), Form: null },
    quizPolls: { icon: tool('quiz_polls'), Form: null },
};
