import type { ReactNode } from 'react';

import type { InvitationSection } from '@/lib/invitation/sections';

// What each place of a designed section shows. Whoever draws a section makes these from the event (words.ts, cover.ts and the others),
// so the drawing itself knows nothing about events.

export type DesignText = {
    shown: string;
    // Where it is saved. None for what the app works out itself, such as the time left.
    path?: string;
    // What the host reads, in grey, once they have emptied it: the design's own words.
    hint?: string;
    // A field of the app's in its place, for a text that isn't saved in the section: the event's name while it is edited.
    field?: ReactNode;
    // For a clock: what a screen reader calls it, with the number in it. It never says it by itself.
    timer?: string;
};
export type DesignPhoto = {
    // None while its place is empty, which only a host who can fill it sees.
    url?: string;
    alt: string;
    // Which part of a photo that is cut shows, as the host set it: 0 is its top, 100 its bottom.
    imageY?: number;
    // The host's buttons over the photo or its empty place, and over what the design draws where there is no photo.
    tools?: ReactNode;
    artTools?: ReactNode;
};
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
    // What the styles read as --item-color: one of the dress code's colours.
    color?: string;
};
export type DesignValues = {
    texts: Record<string, DesignText>;
    photo?: DesignPhoto;
    // The section's list, whatever its name.
    items: DesignItem[];
    // What is true right now, such as "playing".
    flags?: readonly string[];
};

// The saved section, for the texts a host types in.
export type DesignedSection = InvitationSection;
