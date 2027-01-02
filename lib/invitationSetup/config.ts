// The setup wizard's steps and extras, as data per event type (docs/superpowers/specs/2026-12-22-invitation-setup-wizard-design.md).
// Another event type gets the wizard by adding its entry to SETUPS, with a step or form of its own where it needs one
// (components/feed/setup/setupForms), and its own words in useInvitationSetupNames.

export type SetupStepId = 'role' | 'names' | 'place' | 'photo' | 'graduates' | 'text' | 'extras' | 'partner';

export type SetupExtraId =
    | 'rsvp'
    | 'program'
    | 'contact'
    | 'couple'
    | 'parents'
    | 'sponsors'
    | 'godparents'
    | 'stay'
    | 'gift'
    | 'dressCode'
    | 'story'
    | 'gallery'
    | 'faq'
    | 'wishbook'
    | 'heOrShe'
    | 'quizPolls';

export type SetupConfig = {
    // In order. The last one is always the extras. setupSteps adds the host's own questions around them.
    steps: readonly SetupStepId[];
    // In the order the grid shows them. What a new event's invitation starts without (lib/feedStarterSections): each needs
    // its tile here, or it is there from the start. A tile shows only when the event can have it, so the list also holds
    // what an admin can switch on for the type (Event types, Modules).
    extras: readonly SetupExtraId[];
    // The title is two names, "A & B", which the couple's sections repeat. Otherwise it is one name, kept whole.
    couple: boolean;
    // When a reception ticked for the first time starts. null: the wizard doesn't ask for one, and leaves the event's
    // second session alone.
    receptionTime: string | null;
};

const STEPS = ['names', 'place', 'photo', 'text', 'extras'] as const;

const WEDDING: SetupConfig = {
    steps: STEPS,
    extras: ['rsvp', 'program', 'contact', 'couple', 'sponsors', 'stay', 'gift', 'dressCode', 'story', 'gallery', 'faq', 'wishbook', 'quizPolls'],
    couple: true,
    receptionTime: '21:00',
};

const BAPTISM: SetupConfig = {
    steps: STEPS,
    extras: [
        'rsvp',
        'program',
        'contact',
        'parents',
        'godparents',
        'stay',
        'gift',
        'dressCode',
        'gallery',
        'faq',
        'wishbook',
        'quizPolls',
        'heOrShe',
    ],
    couple: false,
    receptionTime: '14:00',
};

// And every other type without a guide of its own.
const BIRTHDAY: SetupConfig = {
    steps: STEPS,
    extras: ['rsvp', 'program', 'contact', 'stay', 'gift', 'dressCode', 'gallery', 'faq', 'wishbook', 'heOrShe'],
    couple: false,
    receptionTime: null,
};

// Its graduates take the cover photo's place at the top.
const GRADUATION: SetupConfig = { ...BIRTHDAY, steps: ['names', 'place', 'graduates', 'text', 'extras'] };

const SETUPS: Readonly<Record<string, SetupConfig>> = {
    WEDDING,
    BAPTISM,
    BIRTHDAY,
    BABY_SHOWER: BIRTHDAY,
    GENDER_REVEAL: BIRTHDAY,
    GRADUATION,
    PRIVATE_PARTY: BIRTHDAY,
    SOCIAL_EVENT: BIRTHDAY,
    REUNION: BIRTHDAY,
};

// null: the wizard isn't there for this event type.
export function setupConfig(eventType: string): SetupConfig | null {
    return SETUPS[eventType] ?? null;
}

// The questions that are about the host, not the invitation, which used to open as pop-ups of their own (owner, 2026-12-26):
// their role in the event, and whether the partner may show their name on its page.
export type SetupQuestions = { role: boolean; partner: boolean };

export function setupSteps(eventType: string, { role, partner }: SetupQuestions): readonly SetupStepId[] {
    return [...(role ? (['role'] as const) : []), ...(setupConfig(eventType)?.steps ?? []), ...(partner ? (['partner'] as const) : [])];
}

export function isCouple(eventType: string): boolean {
    return setupConfig(eventType)?.couple ?? false;
}
