'use client';

import { createContext, useContext } from 'react';

import type { FeedCoverLook } from '@/lib/feedCoverLook';

// The theme's design of the cover on a new event's invitation. Each page draws its cover through its own function, so
// the top hands the look here, as with the frame (useFeedCoverFrameContext). Null: the cover's usual look.
export const FeedCoverLookContext = createContext<FeedCoverLook | null>(null);

export function useFeedCoverLookContext(): FeedCoverLook | null {
    return useContext(FeedCoverLookContext);
}
