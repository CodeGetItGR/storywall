import type { DesignWords } from '@/lib/designs/format';
import type { DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { dateDisplayModel } from '@/lib/invitation/dateDisplay';
import type { InvitationSection } from '@/lib/invitation/sections';
import { invitationLongDateOf } from '@/lib/invitation/sharePreview';

type DateSection = Extract<InvitationSection, { type: 'date' }>;

// The day in one line and in pieces, in the language the host picked for it, as on any other theme. Each piece may be
// the host's own word; the line is written out from the date itself.
export function dateValues(section: DateSection, words: Record<string, DesignWords>, lang: 'el' | 'en'): DesignValues {
    const { lang: dateLang, weekday, number, monthGenitive, yearLabel, time } = dateDisplayModel(section.data);
    const date = invitationLongDateOf(section.data.iso, dateLang);
    const texts = {
        ...ownTexts(words, lang, section),
        weekday: { shown: weekday, path: 'day' },
        day: { shown: number, path: 'number' },
        month: { shown: monthGenitive, path: 'monthGenitive' },
        year: { shown: yearLabel, path: 'yearLabel' },
        time: { shown: time, path: 'time' },
    };
    return { texts: date ? { ...texts, date: { shown: date } } : texts, items: [] };
}
