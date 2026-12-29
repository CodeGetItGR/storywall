import type { DesignSectionName } from '@/lib/designs/contract';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';

// Every section that a saved one can be. Not 'plain': that is under the app's own drawing of whatever isn't here.
export type SavedSectionName = Exclude<DesignSectionName, 'plain'>;

const SECTIONS: Partial<Record<SectionType, SavedSectionName>> = {
    feedCover: 'cover',
    invitation: 'invitation',
    date: 'date',
    countdown: 'countdown',
    baby: 'baby',
    parentsPhoto: 'parents',
    godparents: 'godparents',
    coupleNames: 'names',
    coupleProfiles: 'couple',
    weddingSponsors: 'sponsors',
    ourStoryProposal: 'story',
    locations: 'places',
    game: 'game',
    gallery: 'photos',
    photo: 'photo',
    dressCode: 'dress-code',
    gift: 'gift',
    accommodation: 'stay',
    faq: 'faq',
    contact: 'contact',
    coupleContact: 'contact',
    feedRsvp: 'rsvp',
};
// The event's gift account shows in the wishlist's block, and an event with that tool never gets a gift section.
const MODULES: Partial<Record<string, SavedSectionName>> = { schedule: 'schedule', wishbook: 'wishes', wishlist: 'gift' };

// Which section of a design draws a saved one. Null: a design has none for it, and the app draws its own.
export function designSectionFor(section: Pick<InvitationSection, 'type' | 'data'>): SavedSectionName | null {
    const tool = moduleOfBlock(section);
    return (tool ? MODULES[tool] : SECTIONS[section.type]) ?? null;
}
