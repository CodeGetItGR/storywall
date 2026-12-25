import type { EventDetailResponseDto } from '@/lib/api/types';
import { formatDate } from '@/lib/datetime';
import { eventDayOf } from '@/lib/feedMode';
import type { OpeningWords } from '@/lib/openings/opening';
import { sealMark } from '@/lib/openings/openingNames';

type WordsEvent = Pick<EventDetailResponseDto, 'title' | 'eventType' | 'schedule' | 'sessions'>;

// What an opening writes for this event: its title, the seal's mark and the event day, as the invitation's language says it.
export function openingWords(event: WordsEvent, locale: string): OpeningWords {
    const day = eventDayOf(event);
    return {
        title: event.title,
        mark: sealMark(event.title, event.eventType),
        date:
            day &&
            formatDate(locale === 'en' ? 'en-GB' : 'el', `${day}T12:00:00Z`, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
            }),
    };
}
