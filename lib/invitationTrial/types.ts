import type { EventGiftAccountRequestDto, EventTypeConvention, FeedLayoutDto } from '@/lib/api/types';
import type { SetupMarker } from '@/lib/invitationSetup/opening';

// A trial: an invitation someone designs before there is an event (guestwall-be InvitationTrialController).

export type TrialReception = {
    title: string | null;
    startAt: string | null;
    locationName: string | null;
    locationAddress: string | null;
    mapsUrl: string | null;
};

// The priced extras picked that have no section of their own in the design.
export type TrialExtra = 'qr' | 'socialFeed';

export type TrialDetails = {
    title: string | null;
    description: string | null;
    startAt: string | null;
    endAt: string | null;
    timezone: string | null;
    locationName: string | null;
    locationAddress: string | null;
    mapsUrl: string | null;
    rsvpDeadline: string | null;
    coverImageId: string | null;
    reception: TrialReception | null;
    giftAccount: EventGiftAccountRequestDto | null;
    setupMark: SetupMarker | null;
    extras: TrialExtra[];
};

// Once it became an event, only id and eventId are sent.
export type InvitationTrialDto = Pick<FeedLayoutDto, 'document' | 'design' | 'pageTone' | 'slotTones' | 'imageUrls'> & {
    id: string;
    token: string | null; // only when it is created
    eventId: string | null;
    eventType: EventTypeConvention;
    revision: number;
    expiresAt: string;
    owned: boolean;
    uploadsAccepted: boolean;
    themeSlug: string;
    details: TrialDetails;
    coverUrl: string | null;
};

export type InvitationTrialSummaryDto = {
    id: string;
    title: string | null;
    themeSlug: string;
    themeName: string;
    eventType: EventTypeConvention;
    startAt: string | null;
    updatedAt: string;
    expiresAt: string;
};
