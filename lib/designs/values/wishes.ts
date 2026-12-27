import type { DesignWords } from '@/lib/designs/format';
import type { DesignItem, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { FEED_WISH_CARDS } from '@/lib/feedModuleContent';

export type DesignWish = { id: string; guestName: string | null; message: string };

// The newest wishes, as many as the feed shows, and the design's own words. fresh: the one that was just sent.
export function wishesValues(
    wishes: readonly DesignWish[],
    fresh: string | null,
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
): DesignValues {
    const items = wishes.slice(0, FEED_WISH_CARDS).map(({ id, guestName, message }, index): DesignItem => {
        const author = guestName?.trim();
        return {
            id,
            texts: { text: { shown: message }, ...(author && { author: { shown: author } }) },
            // From the oldest on, so one that comes in front changes no other's look.
            turn: wishes.length - 1 - index,
            fresh: id === fresh,
        };
    });
    return { texts: ownTexts(words, lang), items };
}
