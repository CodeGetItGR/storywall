'use client';

import { createContext, useContext } from 'react';

import type { FeedScheduleLook } from '@/lib/feedScheduleLook';

// The theme's design of the schedule on a new event's invitation. Each page draws its tools' blocks through its own
// function, so the block's shell hands the look here, as with the cover (useFeedCoverLookContext). Null: the usual timeline.
export const FeedScheduleLookContext = createContext<FeedScheduleLook | null>(null);

export function useFeedScheduleLookContext(): FeedScheduleLook | null {
    return useContext(FeedScheduleLookContext);
}
