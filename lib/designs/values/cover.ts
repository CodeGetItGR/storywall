import type { DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignText, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { dateTimeFormat } from '@/lib/format';
import { localDateTime } from '@/lib/invitation/eventLinks';
import { invitationLongDateOf } from '@/lib/invitation/sharePreview';

type CoverEvent = { title: string; startAt: string | null; timeZone: string; place: string | null };

// The day and the hour as the clock at the event's place shows them, written out in the guest's language.
function whenOf({ startAt, timeZone }: CoverEvent, lang: 'el' | 'en'): Record<string, DesignText> {
    const local = startAt && localDateTime(startAt, timeZone);
    const date = local && invitationLongDateOf(local, lang);
    if (!date) return {};
    const clock = dateTimeFormat(lang === 'en' ? 'en-GB' : 'el', { hour: 'numeric', minute: '2-digit', hourCycle: 'h12', timeZone: 'UTC' });
    return { date: { shown: date }, time: { shown: clock.format(new Date(`${local}Z`)) } };
}

// The first screen: the event's name, when and where, and the design's own words.
export function coverValues(event: CoverEvent, words: Record<string, DesignWords>, lang: 'el' | 'en', section?: DesignedSection): DesignValues {
    const texts = { ...ownTexts(words, lang, section), title: { shown: event.title }, ...whenOf(event, lang) };
    return { texts: event.place ? { ...texts, place: { shown: event.place } } : texts, items: [] };
}
