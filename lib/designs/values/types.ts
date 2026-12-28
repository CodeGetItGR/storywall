import type { InvitationSection } from '@/lib/invitation/sections';

// What each place of a designed section shows. Whoever draws a section makes these from the event (words.ts, people.ts),
// so the drawing itself knows nothing about events.

export type DesignText = {
    shown: string;
    // Where it is saved. None for a text only the design has, which nobody can edit yet.
    path?: string;
    // For a clock: what a screen reader calls it, with the number in it. It never says it by itself.
    timer?: string;
};
export type DesignPhoto = { url: string; alt: string };
export type DesignItem = {
    id: string;
    texts: Record<string, DesignText>;
    photo?: DesignPhoto;
    // Which look is its own, as in data-item="ceremony".
    kind?: string;
    // Which turn it takes among the looks without a kind, when that isn't its place in the list.
    turn?: number;
    // It is happening now, or it was just sent and still arrives.
    now?: boolean;
    fresh?: boolean;
};
export type DesignValues = {
    texts: Record<string, DesignText>;
    photo?: DesignPhoto;
    // The section's list, whatever its name.
    items: DesignItem[];
    // What is true right now, such as "playing".
    flags?: readonly string[];
};

type SectionOf<T extends InvitationSection['type']> = Extract<InvitationSection, { type: T }>;
// The saved sections whose texts a host can type in.
export type DesignedSection = SectionOf<'parentsPhoto'> | SectionOf<'godparents'>;
