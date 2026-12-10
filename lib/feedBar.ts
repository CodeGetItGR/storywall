import type { EventTypeConvention } from '@/lib/api/types';
import type { FeedNextStep } from '@/lib/feedPhase';
import type { InvitationSection } from '@/lib/invitation/sections';

// KAN-320: on a phone the feed page's bar takes the tab bar's place. The page publishes what only it knows (the next
// step and its sections); the tab bar, which owns Home, the account and the other tabs, draws the bar from it.

export type FeedBarMain = { step: FeedNextStep; href: string | null; run: (() => void) | null };

export type FeedBar = {
    eventId: string;
    eventType: EventTypeConvention;
    // null: no step left for this viewer, the bar keeps ☰ and + only.
    main: FeedBarMain | null;
    // The invitation's sections in the host's order, for ☰.
    sections: readonly InvitationSection[];
    onSelectSection: (section: InvitationSection) => void;
};

let current: FeedBar | null = null;
const listeners = new Set<() => void>();

export function publishFeedBar(bar: FeedBar | null): void {
    if (current === bar) return;
    current = bar;
    listeners.forEach((listener) => listener());
}

export function subscribeFeedBar(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function feedBarSnapshot(): FeedBar | null {
    return current;
}

// Nothing is published while the server renders.
export function serverFeedBarSnapshot(): null {
    return null;
}
