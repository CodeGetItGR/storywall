import type { DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { CountdownParts } from '@/lib/invitation/countdown';
import type { InvitationLabels } from '@/lib/invitation/labels';

// The time left, with the app's own word for each number and the design's own words.
export function countdownValues(
    { days, hours, mins, secs }: CountdownParts,
    labels: InvitationLabels,
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
    section?: DesignedSection,
): DesignValues {
    const texts = {
        ...ownTexts(words, lang, section),
        days: { shown: days },
        hours: { shown: hours },
        minutes: { shown: mins },
        seconds: { shown: secs },
        daysLabel: { shown: labels.countdownDays },
        hoursLabel: { shown: labels.countdownHours },
        minutesLabel: { shown: labels.countdownMinutes },
        secondsLabel: { shown: labels.countdownSeconds },
    };
    return { texts, items: [] };
}
