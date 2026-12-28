import type { DesignSectionName } from '@/lib/designs/contract';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationSection, SectionType } from '@/lib/invitation/sections';

const SECTIONS: Partial<Record<SectionType, DesignSectionName>> = {
    feedCover: 'cover',
    invitation: 'invitation',
    countdown: 'countdown',
    parentsPhoto: 'parents',
    godparents: 'godparents',
    locations: 'places',
    game: 'game',
    gallery: 'photos',
    gift: 'gift',
    feedRsvp: 'rsvp',
};
// The event's gift account shows in the wishlist's block, and an event with that tool never gets a gift section.
const MODULES: Partial<Record<string, DesignSectionName>> = { schedule: 'schedule', wishbook: 'wishes', wishlist: 'gift' };

// Which section of a design draws a saved one. Null: a design has none for it, and the app draws its own.
export function designSectionFor(section: Pick<InvitationSection, 'type' | 'data'>): DesignSectionName | null {
    const tool = moduleOfBlock(section);
    return (tool ? MODULES[tool] : SECTIONS[section.type]) ?? null;
}
