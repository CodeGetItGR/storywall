import { describe, expect, it } from 'vitest';

import { placesValues } from '@/lib/designs/values/places';
import type { EventPlace } from '@/lib/invitation/eventPlaces';

const WORDS = { heading: { el: 'Πού θα μας βρείτε', en: 'Where to find us' } };
const place = (name: string, more: Partial<EventPlace> = {}): EventPlace => ({
    key: name.toLowerCase(),
    sessions: ['Βάπτιση'],
    name,
    address: 'Πεύκων 1, Αθήνα',
    mapUrl: `https://maps.example/${name}`,
    source: 'schedule',
    ...more,
});
const itemsOf = (places: EventPlace[]) =>
    placesValues(places, WORDS, 'el').items.map(({ texts, ...item }) => ({
        ...item,
        ...Object.fromEntries(Object.entries(texts).map(([name, text]) => [name, text.shown])),
    }));

describe('placesValues', () => {
    it('gives each place its name, its address, what is held there and the look of its kind', () => {
        const places = [
            place('Ξωκλήσι', { art: 'ceremony' }),
            place('Κήπος', { art: 'welcome', sessions: ['Καλωσόρισμα', 'Φωτογραφίες'] }),
            place('Κτήμα', { art: 'reception', sessions: ['Φαγητό'] }),
        ];
        const address = 'Πεύκων 1, Αθήνα';
        expect(itemsOf(places)).toEqual([
            { id: 'ξωκλήσι', kind: 'ceremony', name: 'Ξωκλήσι', sessions: 'Βάπτιση', address },
            { id: 'κήπος', kind: 'welcome', name: 'Κήπος', sessions: 'Καλωσόρισμα · Φωτογραφίες', address },
            { id: 'κτήμα', kind: 'reception', name: 'Κτήμα', sessions: 'Φαγητό', address },
        ]);
    });

    // An event's own place has no sessions, and only weddings and baptisms have kinds of places.
    it('leaves blank what a place doesn’t have', () => {
        expect(itemsOf([place('Κτήμα', { sessions: [], address: '' })])).toEqual([
            { id: 'κτήμα', kind: undefined, name: 'Κτήμα', sessions: '', address: '' },
        ]);
        expect(itemsOf([])).toEqual([]);
    });

    it('has the design’s own words in the guest’s language', () => {
        expect(placesValues([], WORDS, 'el').texts).toEqual({ heading: { shown: 'Πού θα μας βρείτε' } });
        expect(placesValues([], WORDS, 'en').texts.heading.shown).toBe('Where to find us');
    });
});
