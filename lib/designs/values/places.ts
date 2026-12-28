import type { DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignItem, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import type { EventPlace } from '@/lib/invitation/eventPlaces';

const itemOf = ({ key, name, address, sessions, art }: EventPlace): DesignItem => ({
    id: key,
    kind: art,
    texts: { name: { shown: name }, address: { shown: address }, sessions: { shown: sessions.join(' · ') } },
});

// Where the event happens, each place once with what is held there, and the design's own words. A place's map is a part
// of the app (MapPart).
export function placesValues(
    places: readonly EventPlace[],
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
    section?: DesignedSection,
): DesignValues {
    return { texts: ownTexts(words, lang, section), items: places.map(itemOf) };
}
