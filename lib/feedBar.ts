import type { Ref } from 'react';

import type { ElementSpan } from '@/hooks/useElementSpan';
import type { EventTypeConvention } from '@/lib/api/types';
import type { FeedMode } from '@/lib/feedMode';
import type { FeedNextStep } from '@/lib/feedPhase';
import type { InvitationSection } from '@/lib/invitation/sections';

// KAN-320: the feed page's bar takes the tab bar's place on a phone, and shows on a computer too (desktopSpan). The page
// publishes what only it knows (the next step and its sections); the tab bar, which owns Home, the account and the other
// tabs, draws the bar from it.

export type FeedBarMain = { step: FeedNextStep; href: string | null; run: (() => void) | null };

// The bar's big middle button (KAN-344). compose: the + (Post / Story / Song) when the viewer can post. edit: the host's
// Edit pencil in the Invitation view. socialFeed: takes the Invitation view to Social Feed. null: no middle button.
export type FeedBarMiddle =
    { kind: 'compose' } | { kind: 'edit'; run: () => void; buttonRef?: Ref<HTMLButtonElement> } | { kind: 'socialFeed'; run: () => void } | null;

// The Invitation | Social Feed switch, for the right sidebar on a computer (owner, 2026-12-29).
export type FeedBarModeSwitch = { mode: FeedMode; onSelect: (mode: FeedMode) => void };

export type FeedBar = {
    eventId: string;
    eventType: EventTypeConvention;
    // null: no step left for this viewer; the bar leaves its slot out.
    main: FeedBarMain | null;
    middle: FeedBarMiddle;
    // The invitation's sections in the host's order, for ☰. None on Social Feed.
    sections: readonly InvitationSection[];
    // The Playlist page's row in ☰. Off on the Invitation (owner, 2026-12-27).
    showsPlaylist: boolean;
    onSelectSection: (section: InvitationSection) => void;
    // The feed column the bar is centred on on a computer: the Invitation and Social Feed have it there too (owner,
    // 2026-12-29). null: phones only, as on every other page.
    desktopSpan: ElementSpan | null;
    // null: the page has no switch.
    modeSwitch: FeedBarModeSwitch | null;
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
