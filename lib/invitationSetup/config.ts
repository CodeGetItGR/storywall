// The setup wizard's steps and extras, as data per event type (docs/superpowers/specs/2026-12-22-invitation-setup-wizard-design.md).
// Another event type gets the wizard by adding its entry to SETUPS, with a step or form of its own where it needs one
// (components/feed/setup/setupForms). Nothing else knows about weddings.

export type SetupStepId = 'names' | 'place' | 'photo' | 'text' | 'extras';

export type SetupExtraId =
    | 'rsvp'
    | 'program'
    | 'contact'
    | 'couple'
    | 'parents'
    | 'sponsors'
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
};

const WEDDING: SetupConfig = {
    steps: ['names', 'place', 'photo', 'text', 'extras'],
    extras: ['rsvp', 'program', 'contact', 'couple', 'parents', 'sponsors', 'stay', 'gift', 'dressCode', 'story', 'gallery', 'faq'],
};

const SETUPS: Readonly<Record<string, SetupConfig>> = { WEDDING };

// null: the wizard isn't there for this event type.
export function setupConfig(eventType: string): SetupConfig | null {
    return SETUPS[eventType] ?? null;
}
