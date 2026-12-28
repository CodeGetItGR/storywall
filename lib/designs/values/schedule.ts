import { formatDate, formatTime } from '@/lib/datetime';
import type { DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignItem, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { FeedScheduleDay } from '@/lib/feedSchedule';

const HOUR = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } as const;
const DAY = { weekday: 'long', day: 'numeric', month: 'long' } as const;

// The event's schedule in one row, each item with its hour as the clock at the event's place shows it, and the design's
// own words. The day is said once, where it begins, and only when there are several.
export function scheduleValues(
    days: readonly FeedScheduleDay[],
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
    section?: DesignedSection,
): DesignValues {
    // As on the cover, the day before the month.
    const locale = lang === 'en' ? 'en-GB' : 'el';
    const items = days.flatMap(({ day, timeZone, rows }) =>
        rows.map(({ session, state }, index): DesignItem => {
            const isFirst = days.length > 1 && index === 0;
            return {
                id: session.id,
                texts: {
                    title: { shown: session.title },
                    time: { shown: formatTime(locale, session.startAt, { ...HOUR, timeZone }) },
                    place: { shown: session.locationName ?? '' },
                    day: { shown: isFirst ? formatDate(locale, session.startAt ?? day, { ...DAY, timeZone }) : '' },
                },
                now: state === 'now',
            };
        }),
    );
    return { texts: ownTexts(words, lang, section), items };
}
