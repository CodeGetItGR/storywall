import type { EventPatchDto, EventSessionPatchDto, EventSessionRequestDto } from '@/lib/api/types';
import type { TrialDetails, TrialExtra, TrialReception } from '@/lib/invitationTrial/types';

export const EMPTY_TRIAL_DETAILS: TrialDetails = {
    title: null,
    description: null,
    startAt: null,
    endAt: null,
    timezone: null,
    locationName: null,
    locationAddress: null,
    mapsUrl: null,
    rsvpDeadline: null,
    coverImageId: null,
    reception: null,
    giftAccount: null,
    setupMark: null,
    extras: [],
};

const TRIAL_EXTRAS: readonly TrialExtra[] = ['qr', 'socialFeed'];

// Those a trial keeps beside its design, once each: the guest book is a section of it.
export function trialExtras(ids: readonly string[]): TrialExtra[] {
    return TRIAL_EXTRAS.filter((id) => ids.includes(id));
}

const EMPTY_RECEPTION: TrialReception = { title: null, startAt: null, locationName: null, locationAddress: null, mapsUrl: null };

type Typed = string | null | undefined;

// The fields a patch names. The event's screens empty a field by sending '', which a trial keeps as null.
function named<K extends string>(fields: Record<K, Typed>): Partial<Record<K, string | null>> {
    const entries = (Object.entries(fields) as [K, Typed][]).filter(([, value]) => value !== undefined);
    return Object.fromEntries(entries.map(([key, value]) => [key, value || null])) as Partial<Record<K, string | null>>;
}

// What the editor would send to the event, written on the trial. A field a trial doesn't have is left out.
export function applyEventPatch(details: TrialDetails, patch: EventPatchDto): TrialDetails {
    const { title, description, startAt, endAt, timezone, locationName, locationAddress, mapsUrl, rsvpDeadline, coverMediaId } = patch;
    return {
        ...details,
        ...named({ title, description, startAt, endAt, timezone, locationName, locationAddress, mapsUrl, rsvpDeadline, coverImageId: coverMediaId }),
    };
}

// A request makes the reception anew, a patch changes the one there is, null takes it away.
export function applyReception(details: TrialDetails, input: EventSessionRequestDto | EventSessionPatchDto | null): TrialDetails {
    if (!input) return { ...details, reception: null };
    const { title, startAt, locationName, locationAddress, mapsUrl } = input;
    const base = 'eventId' in input ? EMPTY_RECEPTION : (details.reception ?? EMPTY_RECEPTION);
    return { ...details, reception: { ...base, ...named({ title, startAt, locationName, locationAddress, mapsUrl }) } };
}
