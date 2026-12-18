'use client';

import { createContext, useContext } from 'react';

import type { FeedInlineText } from '@/components/feed/edit/FeedInlineField';

// The event's title sits deep inside each cover's drawing (photo, illustration, theme art, graduates), so props can't
// reach it. Edit mode hands it here to be typed in place (KAN-279); its preview, to show what was typed. Without it the
// title is the saved one, as plain text.
export type FeedEventTitle = { text: FeedInlineText; editable: boolean };

export const FeedEventTitleContext = createContext<FeedEventTitle | null>(null);

export function useFeedEventTitleContext(): FeedEventTitle | null {
    return useContext(FeedEventTitleContext);
}
