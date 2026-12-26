import { addDays, localDay } from '@/lib/datetime';
import { type JourneyPhase, journeyTimeZone, phaseOfDay, primaryDay } from '@/lib/eventJourney';

// KAN-320: the Social Feed's phase card and the phone bar's main button.

type PhaseEvent = Parameters<typeof primaryDay>[0];

// The hour, in the event's time zone, the day after the event becomes "after" (owner, 2026-12-01).
export const AFTER_STARTS_AT_HOUR = 6;

function localHour(now: Date, timeZone: string): number {
    const hour = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(now);
    return Number(hour);
}

// "On the day" runs from 00:00 on the event's day to 06:00 the next morning, in the event's time zone. An event
// without a date is always before its day.
export function feedPhase(event: PhaseEvent, now: Date): JourneyPhase {
    const primary = primaryDay(event);
    const timeZone = journeyTimeZone(event);
    const today = localDay(now, timeZone);
    if (primary !== null && today === addDays(primary, 1) && localHour(now, timeZone) < AFTER_STARTS_AT_HOUR) return 'day';
    return phaseOfDay(today, primary);
}

// The main button: the guest's next step.
export type FeedNextStep = 'rsvp' | 'calendar' | 'photo' | 'wish' | 'share';

export type NextStepInput = {
    phase: JourneyPhase;
    isHost: boolean;
    // The guest still has to reply (today's RSVP prompt rule).
    rsvpPending: boolean;
    // The guest has left a wish.
    hasWished: boolean;
    // Which steps this viewer can take on this event.
    can: Record<Exclude<FeedNextStep, 'rsvp'>, boolean>;
};

// Before the day: RSVP until the guest replies, then Save date; hosts and co-hosts Share. On the day: Add photo.
// After the day: Add wish until the guest leaves one, then Add photo. A step this viewer can't take falls through to
// the next one; null when none is left.
export function feedNextStep({ phase, isHost, rsvpPending, hasWished, can }: NextStepInput): FeedNextStep | null {
    const order: FeedNextStep[] =
        phase === 'before'
            ? isHost
                ? ['share', 'calendar', 'photo']
                : rsvpPending
                  ? ['rsvp', 'calendar', 'photo']
                  : ['calendar', 'photo']
            : phase === 'day'
              ? ['photo', 'wish']
              : hasWished
                ? ['photo']
                : ['wish', 'photo'];
    return order.find((step) => step === 'rsvp' || can[step]) ?? null;
}

// The one card above the first post.
export type FeedPhaseCard = 'rsvp' | 'schedule' | 'nowNext' | 'photoPrompt' | 'gallery' | 'wishbook';

export type PhaseCardInput = {
    phase: JourneyPhase;
    rsvpPending: boolean;
    // The schedule still has a session to come or under way.
    hasUpcomingSessions: boolean;
    // The schedule has a session today (under way or to come).
    hasSessionsToday: boolean;
    // The host's photo prompt, when they wrote one.
    hasPhotoPrompt: boolean;
    galleryAvailable: boolean;
    // The gallery's photo count; null while it loads.
    photoCount: number | null;
    wishbookAvailable: boolean;
};

// Before the day: RSVP, or the schedule once the guest has replied. On the day: now and next, or the host's photo
// prompt without a schedule. After the day: the gallery, or the wishbook without photos. When the card has nothing
// for this guest it moves on to the next one that fits; null when none does (owner, 2026-12-01 and 2026-12-10).
export function feedPhaseCard(input: PhaseCardInput): FeedPhaseCard | null {
    const { phase, rsvpPending, hasUpcomingSessions, hasSessionsToday, hasPhotoPrompt, galleryAvailable, photoCount, wishbookAvailable } = input;
    if (phase === 'before') {
        if (rsvpPending) return 'rsvp';
        return hasUpcomingSessions ? 'schedule' : null;
    }
    if (phase === 'day') {
        if (hasSessionsToday) return 'nowNext';
        return hasPhotoPrompt ? 'photoPrompt' : null;
    }
    // While the photos load the gallery keeps its place, so the card doesn't swap under the guest.
    if (galleryAvailable && (photoCount === null || photoCount > 0)) return 'gallery';
    return wishbookAvailable ? 'wishbook' : null;
}

// The phase card is off for now (owner, 2026-12-11); the bar's next step stays.
export const SHOWS_PHASE_CARD = false;

// The host's Feed section the card already shows: it isn't drawn a second time (owner, 2026-12-10).
export function phaseCardTwin(card: FeedPhaseCard | null): 'feedSchedule' | 'feedPrompt' | null {
    if (card === 'schedule' || card === 'nowNext') return 'feedSchedule';
    return card === 'photoPrompt' ? 'feedPrompt' : null;
}
