// The setup wizard's steps and extras, as data per event type (docs/superpowers/specs/2026-12-22-invitation-setup-wizard-design.md).
// Another event type gets the wizard by adding its entry to SETUPS, with a step or form of its own where it needs one
// (components/feed/setup/setupForms), and its own words in useInvitationSetupNames.

export type SetupStepId = 'names' | 'place' | 'photo' | 'graduates' | 'text' | 'extras';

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
    | 'faq';

export type SetupConfig = {
    // In order. The last one is always the extras.
    steps: readonly SetupStepId[];
    // In the order the grid shows them.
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
    extras: ['rsvp', 'program', 'contact', 'couple', 'parents', 'sponsors', 'stay', 'gift', 'dressCode', 'story', 'gallery', 'faq'],
    couple: true,
    receptionTime: '21:00',
};

const BAPTISM: SetupConfig = {
    steps: STEPS,
    extras: ['rsvp', 'program', 'contact', 'parents', 'godparents', 'stay', 'gift', 'gallery', 'faq'],
    couple: false,
    receptionTime: '14:00',
};

const BIRTHDAY: SetupConfig = {
    steps: STEPS,
    extras: ['rsvp', 'program', 'contact', 'stay', 'gallery', 'faq'],
    couple: false,
    receptionTime: null,
};

// Baby showers and gender reveals.
const BABY: SetupConfig = { ...BIRTHDAY, extras: ['rsvp', 'program', 'contact', 'stay', 'gift', 'gallery', 'faq'] };

// Its graduates take the cover photo's place at the top.
const GRADUATION: SetupConfig = { ...BIRTHDAY, steps: ['names', 'place', 'graduates', 'text', 'extras'] };

const SETUPS: Readonly<Record<string, SetupConfig>> = { WEDDING, BAPTISM, BIRTHDAY, BABY_SHOWER: BABY, GENDER_REVEAL: BABY, GRADUATION };

// null: the wizard isn't there for this event type.
export function setupConfig(eventType: string): SetupConfig | null {
    return SETUPS[eventType] ?? null;
}

export function isCouple(eventType: string): boolean {
    return setupConfig(eventType)?.couple ?? false;
}
