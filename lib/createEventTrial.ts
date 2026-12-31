import type { CoverageOptionResponseDto, EventDetailResponseDto, EventPatchDto, PlanTierResponseDto } from '@/lib/api/types';
import type { ReceptionMove } from '@/lib/createEventWizardDraft';
import { datetimeLocalValueToIso, toDatetimeLocalValue } from '@/lib/datetime';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationDocument } from '@/lib/invitation/document';
import { mapsUrl } from '@/lib/invitation/mapLinks';
import { setupConfig } from '@/lib/invitationSetup/config';
import { receptionSession } from '@/lib/invitationSetup/eventValues';
import type { TrialDetails } from '@/lib/invitationTrial/types';
import { getOptionPriceDetails, liveInitialOptions, shortestInitialOption } from '@/lib/planTiers';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';
import { planProduct } from '@/lib/site/products';

// Publishing an invitation designed before there was an event, in the create wizard: which plans fit it, and what is
// saved where. Nothing here asks the server.

// --- Plans ----------------------------------------------------------------------------------------------------------

const REQUIRED = [SAVE_MY_DATE_MODULE_KEY, 'schedule', 'rsvp'] as const;
// The ceremony and the reception.
const RECEPTION_SECTIONS = 2;
// The length the landing page's button names its price for.
const MONTHS = 12;

function hasReceptionRoom({ eventTypeKey, moduleConfigs }: PlanTierResponseDto): boolean {
    if (!setupConfig(eventTypeKey ?? '')?.receptionTime) return true;
    const max = (moduleConfigs?.schedule as { maxSections?: unknown } | undefined)?.maxSections;
    return typeof max !== 'number' || max >= RECEPTION_SECTIONS;
}

// The plans an invitation can be published on: with the invitation, its schedule and RSVP, and room for the reception.
export function trialPlans(plans: readonly PlanTierResponseDto[]): PlanTierResponseDto[] {
    return plans.filter((plan) => REQUIRED.every((key) => plan.moduleKeys.includes(key)) && hasReceptionRoom(plan));
}

const yearOption = (plan: PlanTierResponseDto) => liveInitialOptions(plan).find(({ months }) => months === MONTHS);

// The duration of each plan by its code: the one picked while it is on sale, else 12 months. A plan that sells neither
// starts on its shortest, as in any wizard.
export function trialDurations(plans: readonly PlanTierResponseDto[], picked: Record<string, string> = {}): Record<string, string> {
    return Object.fromEntries(
        plans.flatMap((plan) => {
            const option = liveInitialOptions(plan).find(({ id }) => id === picked[plan.code]) ?? yearOption(plan);
            return option ? [[plan.code, option.id]] : [];
        }),
    );
}

function cheapest(plans: readonly PlanTierResponseDto[]): PlanTierResponseDto | undefined {
    const priceOf = (plan: PlanTierResponseDto) => {
        const option = yearOption(plan) ?? shortestInitialOption(plan);
        return (option && getOptionPriceDetails(plan, option)?.amountMinor) ?? Infinity;
    };
    const forAYear = plans.filter(yearOption);
    return (forAYear.length > 0 ? forAYear : [...plans]).reduce<PlanTierResponseDto | undefined>(
        (lowest, plan) => (!lowest || priceOf(plan) < priceOf(lowest) ? plan : lowest),
        undefined,
    );
}

// The cheapest for 12 months that includes everything used; the cheapest of all when none does.
export function trialPlan(plans: readonly PlanTierResponseDto[], used: readonly string[]): PlanTierResponseDto | undefined {
    return cheapest(plans.filter((plan) => missingFromPlan(plan, used).length === 0)) ?? cheapest(plans);
}

// What the design uses and the plan lacks: it is left out of the invitation at Pay.
export function missingFromPlan(plan: Pick<PlanTierResponseDto, 'moduleKeys'>, used: readonly string[]): string[] {
    return used.filter((key) => !plan.moduleKeys.includes(key));
}

// The tools behind what the invitation shows. The gift account is kept only with its tool.
export function usedModules(document: InvitationDocument): string[] {
    const used = document.sections.flatMap((section) => {
        if (!section.visible) return [];
        if (section.type === 'feedRsvp') return ['rsvp'];
        if (section.type === 'gift') return ['wishlist'];
        return moduleOfBlock(section) ?? [];
    });
    return [...new Set(used)];
}

type Saving = { amountMinor: number; currency: string };

// What all four leaves off the invitation and Social Feed bought apart, for as many guests and as long. As the landing
// pages count it; null when there is nothing to compare or no saving. plans: every plan of the event type.
export function savingAgainstSingles(
    plans: readonly PlanTierResponseDto[],
    plan: PlanTierResponseDto | undefined,
    option: CoverageOptionResponseDto | null,
): Saving | null {
    if (!plan || !option || planProduct(plan) !== 'ALL') return null;
    const now = getOptionPriceDetails(plan, option);
    if (!now) return null;
    const priceOf = (matches: (single: PlanTierResponseDto) => boolean) => {
        const prices = plans.filter(matches).flatMap((single) => {
            const same = liveInitialOptions(single).find(({ months }) => months === option.months);
            const price = same && getOptionPriceDetails(single, same);
            return price && price.currency === now.currency ? [price.amountMinor] : [];
        });
        return prices.length > 0 ? Math.min(...prices) : null;
    };
    const invitation = priceOf((single) => planProduct(single) === 'INVITATION');
    const feed = priceOf((single) => planProduct(single) === 'FEED' && single.maxMembers === plan.maxMembers);
    if (invitation === null || feed === null) return null;
    const amountMinor = invitation + feed - now.amountMinor;
    return amountMinor > 0 ? { amountMinor, currency: now.currency } : null;
}

// --- Title, date and place --------------------------------------------------------------------------------------------

// As the wizard's fields hold them. startAt is the date field's own value, in the device's time zone.
export type TypedDetails = {
    title: string;
    startAt: string;
    timezone: string;
    locationName: string;
    locationAddress: string;
    mapsUrl: string;
};

export function typedDetailsOf(details: Pick<TrialDetails, keyof TypedDetails>): TypedDetails {
    return {
        title: details.title ?? '',
        startAt: toDatetimeLocalValue(details.startAt),
        timezone: details.timezone ?? '',
        locationName: details.locationName ?? '',
        locationAddress: details.locationAddress ?? '',
        mapsUrl: details.mapsUrl ?? '',
    };
}

// What the details step opens with: the invitation's own, and what was typed only where it has none. Typed first after a
// reload of that step, before it was saved.
export function openingDetails(own: TypedDetails, typed: TypedDetails | null, typedFirst: boolean): TypedDetails {
    if (!typed) return own;
    const [first, second] = typedFirst ? [typed, own] : [own, typed];
    return Object.fromEntries((Object.keys(own) as (keyof TypedDetails)[]).map((key) => [key, first[key] || second[key]])) as TypedDetails;
}

const clock = (local: string) => Date.parse(`${local}Z`);

// The moment as far from the new start as it was from the old one, on the clock: a dinner at nine stays at nine when the
// date moves into winter time.
function follow(moment: string | null, before: string | null, startAt: string): string | null {
    if (!moment || !before) return moment;
    const byMs = clock(startAt) - clock(toDatetimeLocalValue(before));
    return datetimeLocalValueToIso(new Date(clock(toDatetimeLocalValue(moment)) + byMs).toISOString().slice(0, 16));
}

type Place = Pick<TypedDetails, 'locationName' | 'locationAddress' | 'mapsUrl'>;

// The place to save, or null when it is the one there is. An old map link doesn't stay on another place.
function changedPlace(before: Place, typed: Place): Place | null {
    const next = { locationName: typed.locationName.trim(), locationAddress: typed.locationAddress.trim(), mapsUrl: typed.mapsUrl.trim() };
    const isMoved = next.locationName !== before.locationName.trim() || next.locationAddress !== before.locationAddress.trim();
    if (!isMoved && next.mapsUrl === before.mapsUrl.trim()) return null;
    if (isMoved && next.mapsUrl && next.mapsUrl === before.mapsUrl.trim()) next.mapsUrl = mapsUrl(next.locationName, next.locationAddress);
    return next;
}

// The link that goes with the typed place (changedPlace).
export function settledMapsUrl(before: TypedDetails, typed: TypedDetails): string {
    return changedPlace(before, typed)?.mapsUrl ?? typed.mapsUrl;
}

// What was typed in the wizard, on the trial. The end and the reception move with the date, and a reply deadline that is no
// longer before the event goes.
export function withTypedDetails(details: TrialDetails, typed: TypedDetails): TrialDetails {
    const before = typedDetailsOf(details);
    const startAt = datetimeLocalValueToIso(typed.startAt);
    const place = changedPlace(before, typed);
    const next: TrialDetails = {
        ...details,
        title: typed.title.trim() || null,
        timezone: typed.timezone || null,
        ...(place && {
            locationName: place.locationName || null,
            locationAddress: place.locationAddress || null,
            mapsUrl: place.mapsUrl || null,
        }),
    };
    if (!startAt || typed.startAt === before.startAt) return next;
    const isLate = details.rsvpDeadline !== null && Date.parse(details.rsvpDeadline) >= Date.parse(startAt);
    return {
        ...next,
        startAt,
        endAt: follow(details.endAt, details.startAt, typed.startAt),
        rsvpDeadline: isLate ? null : details.rsvpDeadline,
        reception: details.reception && { ...details.reception, startAt: follow(details.reception.startAt, details.startAt, typed.startAt) },
    };
}

// The server takes no reception without a name.
export function withReceptionTitle(details: TrialDetails, title: string): TrialDetails {
    if (!details.reception || details.reception.title?.trim()) return details;
    return { ...details, reception: { ...details.reception, title } };
}

// --- The event it became ------------------------------------------------------------------------------------------------

type PublishedEvent = Pick<EventDetailResponseDto, 'title' | 'eventType' | 'schedule' | 'location' | 'sessions'>;

export function typedDetailsOfEvent({ title, schedule, location }: PublishedEvent): TypedDetails {
    const { name: locationName, address: locationAddress, mapsUrl: link } = location;
    return typedDetailsOf({ ...schedule, title, locationName, locationAddress, mapsUrl: link });
}

// What has to change on the event for it to be what the review says; empty when it already is. optionId: its duration.
export function eventChanges(event: PublishedEvent, optionId: string, typed: TypedDetails, wantedOptionId: string): EventPatchDto {
    const before = typedDetailsOfEvent(event);
    const patch: EventPatchDto = {};
    if (typed.title.trim() !== before.title.trim()) patch.title = typed.title.trim();
    if (typed.timezone !== before.timezone) patch.timezone = typed.timezone;
    if (wantedOptionId !== optionId) patch.coverageOptionId = wantedOptionId;
    Object.assign(patch, changedPlace(before, typed));
    const startAt = datetimeLocalValueToIso(typed.startAt);
    if (!startAt || typed.startAt === before.startAt) return patch;
    const { endAt, rsvpDeadline, startAt: oldStart } = event.schedule;
    const end = follow(endAt, oldStart, typed.startAt);
    return {
        ...patch,
        startAt,
        ...(end && { endAt: end }),
        // An event's deadline can't be taken off: a minute before the start, as the setup guide puts it.
        ...(rsvpDeadline &&
            Date.parse(rsvpDeadline) >= Date.parse(startAt) && { rsvpDeadline: new Date(Date.parse(startAt) - 60_000).toISOString() }),
    };
}

// Where the event's reception goes when the review's date isn't the event's. waiting: a move that wasn't saved after the
// event's own date was.
export function movedReception(event: PublishedEvent, typed: TypedDetails, waiting: ReceptionMove | null = null): ReceptionMove | null {
    const stored = receptionSession(event.eventType, event.sessions ?? []);
    const { startAt } = event.schedule;
    const isWaiting = stored !== null && stored !== undefined && stored.id === waiting?.id;
    const reception = stored && isWaiting ? { ...stored, ...waiting.patch } : stored;
    if (!reception?.startAt || !typed.startAt || typed.startAt === toDatetimeLocalValue(startAt)) return isWaiting ? waiting : null;
    const start = follow(reception.startAt, startAt, typed.startAt);
    const end = follow(reception.endAt, startAt, typed.startAt);
    return start ? { id: reception.id, patch: { startAt: start, ...(end && { endAt: end }) } } : null;
}
