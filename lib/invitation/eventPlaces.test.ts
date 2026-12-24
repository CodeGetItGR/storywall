import { describe, expect, it } from 'vitest';

import type { InvitationEventData, InvitationEventSession } from '@/lib/invitation/eventLinks';
import { eventPlaces } from '@/lib/invitation/eventPlaces';

const session = (id: string, startAt: string | null, place: Partial<InvitationEventSession> = {}): InvitationEventSession => ({
    id,
    title: id,
    description: null,
    startAt,
    locationName: null,
    locationAddress: null,
    mapsUrl: null,
    displayOrder: 0,
    isMain: false,
    isSecondary: false,
    ...place,
});

const event = (
    sessions: InvitationEventSession[] | null,
    location: InvitationEventData['location'] = { name: null, address: null, mapsUrl: null },
    eventType = 'WEDDING',
) =>
    ({ eventType, title: 'A & B', timezone: 'Europe/Athens', startAt: null, rsvp: null, cover: null, location, sessions, joinUrl: null }) as InvitationEventData;

const church = { locationName: 'St. Nicholas', locationAddress: 'Pine 1, Athens' };
const villa = { locationName: 'Villa Rosa', locationAddress: 'Sea road 4', mapsUrl: 'https://maps.example/villa' };

describe('eventPlaces', () => {
    it('lists each session with a place, in time order, with the sessions held there', () => {
        const places = eventPlaces(
            event([
                session('Party', '2030-06-20T18:00:00Z', villa),
                session('Ceremony', '2030-06-20T15:00:00Z', church),
                session('Dinner', '2030-06-20T20:00:00Z', { ...villa, locationName: ' villa  rosa ', locationAddress: 'SEA ROAD 4' }),
                session('Photos', '2030-06-20T16:00:00Z'),
            ]),
        );
        expect(places.map(({ sessions, name, address, mapUrl }) => ({ sessions, name, address, mapUrl }))).toEqual([
            {
                sessions: ['Ceremony'],
                name: 'St. Nicholas',
                address: 'Pine 1, Athens',
                mapUrl: 'https://www.google.com/maps/search/?api=1&query=St.%20Nicholas%2C%20Pine%201%2C%20Athens',
            },
            { sessions: ['Party', 'Dinner'], name: 'Villa Rosa', address: 'Sea road 4', mapUrl: 'https://maps.example/villa' },
        ]);
    });

    it("puts sessions without a time last, in the event's order", () => {
        const places = eventPlaces(
            event([
                session('Later', null, { ...villa, displayOrder: 2 }),
                session('Sooner', null, { ...church, displayOrder: 1 }),
                session('Timed', '2030-06-20T15:00:00Z', { locationName: 'Town hall' }),
            ]),
        );
        expect(places.map((place) => place.name)).toEqual(['Town hall', 'St. Nicholas', 'Villa Rosa']);
    });

    it("gives the main session the event's address when it has none", () => {
        const [place] = eventPlaces(
            event([session('Ceremony', null, { locationName: 'St. Nicholas', isMain: true })], { name: 'St. Nicholas', address: 'Pine 1', mapsUrl: null }),
        );
        expect(place.address).toBe('Pine 1');
    });

    it("shows the event's own place without sessions, or without one at a place", () => {
        const location = { name: 'Town hall', address: 'Square 1', mapsUrl: 'https://maps.example/hall' };
        const own = [{ key: 'town hall|square 1', sessions: [], name: 'Town hall', address: 'Square 1', mapUrl: 'https://maps.example/hall', source: 'settings' as const, art: 'ceremony' as const }];
        expect(eventPlaces(event(null, location))).toEqual(own);
        expect(eventPlaces(event([session('Party', '2030-06-20T18:00:00Z')], location))).toEqual(own);
    });

    it('has nothing without any place', () => {
        expect(eventPlaces(event(null))).toEqual([]);
        expect(eventPlaces(event([session('Party', null)]))).toEqual([]);
    });

    it('says where each place is changed: a session place on the schedule, the event’s own place in its settings', () => {
        const withSessions = event([session('Ceremony', '2030-06-20T15:00:00Z', church), session('Party', '2030-06-20T18:00:00Z', villa)]);
        const ownPlaceOnly = event(null, { name: 'Villa Rosa', address: 'Sea road 4', mapsUrl: null });
        expect(eventPlaces(withSessions).every((place) => place.source === 'schedule')).toBe(true);
        expect(eventPlaces(ownPlaceOnly)[0].source).toBe('settings');
    });
});

describe("the theme's place pictures", () => {
    const hall = { locationName: 'Town hall', locationAddress: 'Square 1' };
    const art = (places: ReturnType<typeof eventPlaces>) => places.map((place) => [place.name, place.art]);

    it('gives the main session the ceremony, the secondary the reception and any other place the welcome', () => {
        const places = eventPlaces(
            event([
                session('Ceremony', '2030-06-20T15:00:00Z', { ...church, isMain: true }),
                session('Drinks', '2030-06-20T17:00:00Z', hall),
                session('Reception', '2030-06-20T20:00:00Z', { ...villa, locationName: 'VILLA ROSA', isSecondary: true }),
            ]),
        );
        expect(art(places)).toEqual([
            ['St. Nicholas', 'ceremony'],
            ['Town hall', 'welcome'],
            ['VILLA ROSA', 'reception'],
        ]);
    });

    it('goes by order without a main or secondary session: first the ceremony, last the reception', () => {
        const places = eventPlaces(
            event([session('A', '2030-06-20T15:00:00Z', church), session('B', '2030-06-20T17:00:00Z', hall), session('C', '2030-06-20T20:00:00Z', villa)], undefined, 'BAPTISM'),
        );
        expect(art(places)).toEqual([
            ['St. Nicholas', 'ceremony'],
            ['Town hall', 'welcome'],
            ['Villa Rosa', 'reception'],
        ]);
    });

    it("marks the ceremony's place when the reception is held there too", () => {
        const at = (reception: object) => eventPlaces(event([session('Ceremony', null, { ...church, isMain: true }), session('Reception', null, { ...reception, isSecondary: true })]));
        expect(at(church).map((place) => place.withReception)).toEqual([true]);
        expect(at(villa).map((place) => place.withReception)).toEqual([undefined, undefined]);
    });

    it("names the sessions of the default look's places on other events, and never a reception to follow (KAN-346)", () => {
        const sessions = [session('Party', null, { ...church, isMain: true }), session('Dinner', null, { ...church, isSecondary: true })];
        const [birthday] = eventPlaces(event(sessions, undefined, 'BIRTHDAY'), true);
        expect(birthday).toMatchObject({ art: 'ceremony', namesSessions: true, sessions: ['Party', 'Dinner'] });
        expect(birthday.withReception).toBeUndefined();
        expect(eventPlaces(event(sessions))[0].namesSessions).toBeUndefined();
    });

    it('gives a single place the ceremony', () => {
        expect(art(eventPlaces(event([session('Ceremony', null, { ...church, isSecondary: true })])))).toEqual([['St. Nicholas', 'ceremony']]);
    });

    it('gives no picture on other event types', () => {
        const places = eventPlaces(event([session('Party', null, { ...church, isMain: true }), session('After', null, villa)], undefined, 'BIRTHDAY'));
        expect(places.map((place) => place.art)).toEqual([undefined, undefined]);
    });
});
