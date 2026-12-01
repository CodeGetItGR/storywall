// KAN-320 step 1, prototype only: the Social Feed's phase card and action bar, for the owner's review before any
// production code. Nothing in the app imports this folder; the stories draw it.

export type FeedPhase = 'before' | 'day' | 'after';

// What the phase card shows. The rules that pick one (and fall through when it has nothing) come in step 2; each
// story names the card it shows.
export type PhaseCardKind = 'rsvp' | 'schedule' | 'nowNext' | 'photoPrompt' | 'gallery' | 'wishbook';

export type PhaseActionKey = 'rsvp' | 'calendar' | 'photo' | 'wish';

// The bar's main button and its icon button for each phase. Placeholder choice, for review.
export const PHASE_ACTIONS: Record<FeedPhase, { main: PhaseActionKey; second: PhaseActionKey }> = {
    before: { main: 'rsvp', second: 'calendar' },
    day: { main: 'photo', second: 'wish' },
    after: { main: 'wish', second: 'photo' },
};

// Actions a signed-out guest can't take without an account: they open the join step instead. RSVP and Add to
// calendar work signed out (the public feed takes RSVPs).
export const NEEDS_ACCOUNT: ReadonlySet<PhaseActionKey> = new Set(['photo', 'wish']);
