import type {
    EventDetailResponseDto,
    EventModuleResponseDto,
    EventSessionResponseDto,
    EventTypeConvention,
    MediaResponseDto,
    ModuleKey,
    PlanTierResponseDto,
} from '@/lib/api/types';
import { getCreateEventCatalogEntry } from '@/lib/createEventCatalog';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { extraModuleKey, invitationExtras } from '@/lib/invitationExtras';
import { markedSettings } from '@/lib/invitationSetup/opening';
import { TRIAL_EVENT_ID } from '@/lib/invitationTrial/trialEvent';
import type { TrialDetails } from '@/lib/invitationTrial/types';
import { liveInitialOptions, publicAssignablePlans } from '@/lib/planTiers';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

export { TRIAL_EVENT_ID };

type StandInInput = {
    eventType: EventTypeConvention;
    details: TrialDetails;
    coverUrl: string | null;
    modules: readonly string[];
    createdAt: string;
    // The translated name of the type's first session (createEventCatalog's getInitialSessionTitleKey).
    mainSessionTitle?: string;
};

// A trial always has the finished look and the setup guide, as an event made today.
function newEventTime(createdAt: string): string {
    return Date.parse(createdAt) > Date.parse(EVERY_SECTION_SINCE) ? createdAt : EVERY_SECTION_SINCE;
}

function standInModule(moduleKey: string, createdAt: string): EventModuleResponseDto {
    return {
        id: `${TRIAL_EVENT_ID}-${moduleKey}`,
        eventId: TRIAL_EVENT_ID,
        moduleKey,
        isEnabled: true,
        configuration: null,
        createdAt,
        isAvailable: true,
    };
}

export function standInCover(id: string | null, mediaUrl: string | null, createdAt: string): MediaResponseDto | null {
    if (!id || !mediaUrl) return null;
    return {
        id,
        eventId: TRIAL_EVENT_ID,
        uploaderMemberId: null,
        anonymousUploaderName: null,
        storageKey: '',
        mediaUrl,
        status: 'READY',
        thumbnailUrl: null,
        originalFilename: '',
        mimeType: '',
        mediaType: 'IMAGE',
        fileSize: 0,
        width: null,
        height: null,
        durationSeconds: null,
        metadata: {},
        createdAt,
        deletedAt: null,
    };
}

// The event the host's editor reads while there is none: never stored, never sent.
export function standInEvent({ eventType, details, coverUrl, modules, createdAt, mainSessionTitle }: StandInInput): EventDetailResponseDto {
    const created = newEventTime(createdAt);
    const unmarked = { id: TRIAL_EVENT_ID, brandingSettings: {} };
    return {
        id: TRIAL_EVENT_ID,
        title: details.title ?? '',
        subtitle: null,
        description: details.description,
        eventType,
        visibility: 'PRIVATE',
        schedule: {
            startAt: details.startAt,
            endAt: details.endAt,
            coverageEndsAt: null,
            projectedCoverage: null,
            timezone: details.timezone,
            rsvpDeadline: details.rsvpDeadline,
        },
        location: { name: details.locationName, address: details.locationAddress, mapsUrl: details.mapsUrl },
        coverMedia: standInCover(details.coverImageId, coverUrl, created),
        brandingSettings: (details.setupMark && markedSettings(unmarked, details.setupMark, null)) || {},
        theme: null,
        hosts: [],
        modules: modules.map((moduleKey) => standInModule(moduleKey, created)),
        // An invitation alone: no guests join it, and there is no link to share yet.
        capabilities: {
            kind: 'LITE',
            home: 'MANAGE',
            takesGuests: false,
            hasSchedule: details.startAt !== null,
            showsDetailsSettings: true,
            showsShareLinks: false,
            showsGuestCode: false,
            guestCodeActions: [],
        },
        sessions: standInSessions(eventType, details, mainSessionTitle),
        rsvpSummary: null,
        createdAt: created,
        updatedAt: created,
        deletedAt: null,
        deletionScheduledFor: null,
        status: 'DRAFT',
        suspended: false,
        suspension: null,
        partnerBranding: null,
        partnerBrandingPrompt: null,
    };
}

type SessionFields = Pick<
    EventSessionResponseDto,
    'title' | 'startAt' | 'endAt' | 'locationName' | 'locationAddress' | 'mapsUrl' | 'isMain' | 'isSecondary'
>;

function standInSession(displayOrder: number, fields: SessionFields): EventSessionResponseDto {
    return {
        id: `${TRIAL_EVENT_ID}-session-${displayOrder}`,
        eventId: TRIAL_EVENT_ID,
        description: null,
        displayOrder,
        rsvpEnabled: false,
        createdAt: EVERY_SECTION_SINCE,
        deletedAt: null,
        ...fields,
    };
}

// The main session has the event's own date and place, as the server keeps it. The reception is the second venue of a
// type that has one.
export function standInSessions(eventType: EventTypeConvention, details: TrialDetails, mainTitle = ''): EventSessionResponseDto[] {
    const { startAt, endAt, locationName, locationAddress, mapsUrl, reception } = details;
    const main = standInSession(0, { title: mainTitle, startAt, endAt, locationName, locationAddress, mapsUrl, isMain: true, isSecondary: false });
    if (!reception) return [main];
    const isSecondary = Boolean(getCreateEventCatalogEntry(eventType)?.secondarySessionTitleKey);
    return [main, standInSession(1, { ...reception, title: reception.title ?? '', endAt: null, isMain: false, isSecondary })];
}

// The rest of an event opens after it is paid.
const TRIAL_MODULES: readonly ModuleKey[] = [SAVE_MY_DATE_MODULE_KEY, 'schedule', 'rsvp', 'wishlist', 'he_or_she', 'wishbook', 'gallery'];

// What a started invitation still draws with while none is on sale for its event type.
export const STARTED_TRIAL_MODULES: readonly ModuleKey[] = [SAVE_MY_DATE_MODULE_KEY, 'schedule', 'rsvp', 'wishlist'];

// What the visitor may use: the invitation's own, and the extras with a price. Where the invitation isn't sold alone, what
// the plans that have it hold between them. Pass one event type's plans.
export function trialModules(plans: readonly PlanTierResponseDto[]): string[] {
    const sold = publicAssignablePlans([...plans], 'EVENT').filter(
        (plan) => plan.moduleKeys.includes(SAVE_MY_DATE_MODULE_KEY) && liveInitialOptions(plan).length > 0,
    );
    const invitation = invitationExtras(sold, []);
    const has = invitation
        ? new Set<string>([...invitation.base.moduleKeys, ...invitation.extras.map(({ id }) => extraModuleKey(id))])
        : new Set(sold.flatMap((plan) => plan.moduleKeys));
    return TRIAL_MODULES.filter((moduleKey) => has.has(moduleKey));
}
