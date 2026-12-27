import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { FeedModuleKey, InvitationSection, SectionType } from '@/lib/invitation/sections';
import { isCouple, setupConfig, type SetupExtraId } from '@/lib/invitationSetup/config';

// Where each extra of the setup wizard lives in the invitation: a section, or a tool's block on an event that has the
// tool.
export type ExtraPlace = {
    // The first is the one the wizard's form fills in and adds. The others are older or themed kinds a saved
    // invitation may hold instead: they count as the extra, and are only shown or taken out. Empty for a tool's own.
    types: readonly SectionType[];
    // Its block stands in for the section on an event with the tool.
    module?: FeedModuleKey;
};

const PLACES: Record<SetupExtraId, ExtraPlace> = {
    rsvp: { types: ['feedRsvp'] },
    program: { types: ['program', 'programIcons'], module: 'schedule' },
    contact: { types: ['coupleContact', 'contact'] },
    couple: { types: ['coupleProfiles', 'coupleProfilesSimple'] },
    parents: { types: ['parentsPhoto', 'parentsSimple', 'parents'] },
    sponsors: { types: ['weddingSponsors', 'weddingSponsorsSimple'] },
    godparents: { types: ['godparents'] },
    stay: { types: ['accommodation'] },
    gift: { types: ['gift'], module: 'wishlist' },
    dressCode: { types: ['dressCode'] },
    story: { types: ['ourStoryProposal'] },
    gallery: { types: ['gallery'] },
    faq: { types: ['faq'] },
    wishbook: { types: [], module: 'wishbook' },
    playlist: { types: [], module: 'playlist' },
    heOrShe: { types: [], module: 'he_or_she' },
    quizPolls: { types: [], module: 'quiz_polls' },
};

const ONE_CONTACT: ExtraPlace = { types: ['contact'] };

// A couple has a contact each, any other event has one.
export function placeOf(id: SetupExtraId, eventType: string): ExtraPlace {
    return id === 'contact' && !isCouple(eventType) ? ONE_CONTACT : PLACES[id];
}

// Whether the wizard has a tile for the section on an event of this type.
export function hasSetupTile(section: InvitationSection, eventType: string): boolean {
    const tool = moduleOfBlock(section);
    return (setupConfig(eventType)?.extras ?? []).some((id) => {
        const { types, module } = placeOf(id, eventType);
        return tool ? tool === module : types.includes(section.type);
    });
}
