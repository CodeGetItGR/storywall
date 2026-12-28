import type { DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignItem, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { FEED_WISH_CARDS } from '@/lib/feedModuleContent';

export type DesignWish = { id: string; guestName: string | null; message: string };

// The newest wishes, as many as the feed shows, and the design's own words. sent: the ones this guest has sent since the
// page was opened, in front of the others. Each is marked for good: the runtime takes the mark off when it has arrived.
export function wishesValues(
    wishes: readonly DesignWish[],
    sent: readonly string[],
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
    section?: DesignedSection,
): DesignValues {
    const isSent = ({ id }: DesignWish) => sent.includes(id);
    const inFront = wishes.filter(isSent).length;
    const items = wishes.slice(0, FEED_WISH_CARDS).map((wish, index): DesignItem => {
        const { id, guestName, message } = wish;
        const author = guestName?.trim();
        return {
            id,
            texts: { text: { shown: message }, ...(author && { author: { shown: author } }) },
            // From the first one that was there, which has the first look. Those sent count back from it, so one that
            // comes in front changes no other's look.
            turn: index - inFront,
            fresh: isSent(wish),
        };
    });
    return { texts: ownTexts(words, lang, section), items };
}
