import { describe, expect, it } from 'vitest';

import { storyEvent, storySession } from '@/.storybook/fixtures';
import { toDatetimeLocalValue } from '@/lib/datetime';
import { feedEventData, feedEventDetails } from '@/lib/feedEventDetails';
import {
    deadlinePatch,
    draftEvent,
    hasBadMapLink,
    missingDatePart,
    namesPatch,
    newReceptionTime,
    placeStepPatch,
    readDeadline,
    readEventValues,
    receptionChange,
    type SetupEventValues,
} from '@/lib/invitationSetup/eventValues';

const NOW = Date.parse('2027-01-01T00:00:00Z');
const iso = (local: string) => new Date(local).toISOString();

const main = storySession({ startAt: iso('2027-07-03T18:00'), locationName: 'Church', locationAddress: 'Street 1' });
const party = storySession({
    id: 'ses-party',
    title: 'Party',
    isMain: false,
    isSecondary: true,
    displayOrder: 1,
    startAt: iso('2027-07-03T21:30'),
    endAt: iso('2027-07-04T02:30'),
    locationName: 'Villa',
    locationAddress: 'Road 2',
    mapsUrl: 'https://maps.app.goo.gl/own',
});
const event = storyEvent({
    title: 'Μαρία & Γιάννης',
    schedule: { ...storyEvent().schedule, startAt: main.startAt, endAt: iso('2027-07-04T04:00') },
    location: { name: 'Church', address: 'Street 1', mapsUrl: 'https://maps.app.goo.gl/church' },
    sessions: [main, party],
});
const both = [main, party];
const values = (over: Partial<SetupEventValues> = {}, sessions = both): SetupEventValues => ({ ...readEventValues(event, sessions), ...over });

describe('readEventValues', () => {
    it('reads the names, the date and both places', () => {
        expect(values()).toEqual({
            names: ['Μαρία', 'Γιάννης'],
            date: '2027-07-03',
            time: '18:00',
            ceremony: { name: 'Church', address: 'Street 1', mapLink: 'https://maps.app.goo.gl/church' },
            reception: { time: '21:30', name: 'Villa', address: 'Road 2', mapLink: 'https://maps.app.goo.gl/own' },
        });
    });

    it('puts a title that is not two names whole in the first field', () => {
        const named = (title: string) => readEventValues({ ...event, title }, []).names;
        expect(named('Our wedding')).toEqual(['Our wedding', '']);
        expect(named('A & B & C')).toEqual(['A & B & C', '']);
        expect(named('')).toEqual(['', '']);
    });

    it('reads an event with nothing yet, and leaves a deleted reception out', () => {
        const empty = { ...event, schedule: { ...event.schedule, startAt: null as never }, location: { name: null, address: null, mapsUrl: null } };
        expect(readEventValues(empty, [{ ...party, deletedAt: '2026-01-01T00:00:00Z' }])).toMatchObject({
            date: '',
            time: '',
            ceremony: { name: '', address: '', mapLink: '' },
            reception: null,
        });
    });
});

describe('namesPatch', () => {
    it('joins the filled names', () => {
        expect(namesPatch(event, [' Άννα ', 'Γιάννης'])).toEqual({ title: 'Άννα & Γιάννης' });
        expect(namesPatch(event, ['Άννα', ''])).toEqual({ title: 'Άννα' });
    });

    it('changes nothing for the same names, both empty, or a title only passed through', () => {
        expect(namesPatch(event, ['Μαρία', 'Γιάννης'])).toEqual({});
        expect(namesPatch(event, ['', ' '])).toEqual({});
        expect(namesPatch({ ...event, title: 'Μαρία&Γιάννης' }, ['Μαρία', 'Γιάννης'])).toEqual({});
    });
});

describe('placeStepPatch', () => {
    it('sends nothing when nothing changed, so a pasted map link stays', () => {
        expect(placeStepPatch(event, values(), NOW)).toEqual({});
    });

    it('moves the end with the start', () => {
        expect(placeStepPatch(event, values({ date: '2027-07-10', time: '19:00' }), NOW)).toEqual({
            startAt: iso('2027-07-10T19:00'),
            endAt: iso('2027-07-11T05:00'),
        });
    });

    it('sends the time zone with a first date', () => {
        const undated = { ...event, schedule: { ...event.schedule, startAt: null as never, endAt: null as never, timezone: null as never } };
        const patch = placeStepPatch(undated, values(), NOW);
        expect(patch.startAt).toBe(iso('2027-07-03T18:00'));
        expect(patch.timezone).toBeTruthy();
        expect(patch).not.toHaveProperty('endAt');
    });

    it('keeps the saved date when the field is emptied or the event has started', () => {
        expect(placeStepPatch(event, values({ date: '' }), NOW)).toEqual({});
        expect(placeStepPatch(event, values({ date: '2027-08-01' }), Date.parse('2027-07-04T00:00:00Z'))).toEqual({});
    });

    it('sends a changed place with a new map link, and an emptied one', () => {
        const patch = placeStepPatch(event, values({ ceremony: { name: 'Chapel', address: 'Street 1', mapLink: '' } }), NOW);
        expect(patch).toMatchObject({ locationName: 'Chapel', locationAddress: 'Street 1' });
        expect(patch.mapsUrl).toContain('Chapel');
        expect(placeStepPatch(event, values({ ceremony: { name: '', address: '', mapLink: '' } }), NOW)).toEqual({ locationName: '', locationAddress: '', mapsUrl: '' });
    });

    it('says which half of the date is missing', () => {
        expect(missingDatePart({ date: '2027-07-03', time: '' })).toBe('time');
        expect(missingDatePart({ date: '', time: '18:00' })).toBe('date');
        expect(missingDatePart({ date: '', time: '' })).toBeNull();
        expect(missingDatePart({ date: '2027-07-03', time: '18:00' })).toBeNull();
    });
});

describe("a place's map link", () => {
    const own = 'https://maps.app.goo.gl/church';
    const search = (name: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}`;
    const at = (mapsUrl: string | null) => ({ ...event, location: { name: 'Church', address: 'Street 1', mapsUrl } });
    const typed = (over: Partial<SetupEventValues['ceremony']>, from = at(own)) => {
        const read = readEventValues(from, both);
        return placeStepPatch(from, { ...read, ceremony: { ...read.ceremony, ...over } }, NOW).mapsUrl;
    };

    it("is empty in the field while it is only the search, whatever name that was made for", () => {
        for (const mapsUrl of [null, search('Church, Street 1'), search('An older name')]) {
            expect(readEventValues(at(mapsUrl), both).ceremony.mapLink).toBe('');
            expect(placeStepPatch(at(mapsUrl), readEventValues(at(mapsUrl), both), NOW)).toEqual({});
        }
    });

    it("stays when the name or the address changes, and the search follows them", () => {
        expect(typed({ name: 'Chapel' })).toBe(own);
        expect(typed({ name: 'Chapel' }, at(search('Church, Street 1')))).toBe(search('Chapel, Street 1'));
    });

    it('is saved on its own, with https:// put before a bare address', () => {
        expect(typed({ mapLink: ' maps.app.goo.gl/new ' })).toBe('https://maps.app.goo.gl/new');
        expect(typed({ mapLink: '' })).toBe(search('Church, Street 1'));
        const next = values({ reception: { ...values().reception!, mapLink: 'https://maps.app.goo.gl/new' } });
        expect(receptionChange(event, both, next, '')).toMatchObject({ kind: 'update', patch: { mapsUrl: 'https://maps.app.goo.gl/new' } });
    });

    it('can be seen not to be a link', () => {
        expect(hasBadMapLink(values())).toBe(false);
        expect(hasBadMapLink(values({ reception: null }))).toBe(false);
        expect(hasBadMapLink(values({ ceremony: { name: '', address: '', mapLink: 'next to the sea' } }))).toBe(true);
        expect(hasBadMapLink(values({ reception: { ...values().reception!, mapLink: 'next to the sea' } }))).toBe(true);
    });
});

describe('receptionChange', () => {
    const change = (next: SetupEventValues, sessions = both) => receptionChange(event, sessions, next, 'Δεξίωση');

    it('leaves it alone when nothing changed', () => {
        expect(change(values())).toEqual({ kind: 'none' });
        expect(change(values({}, [main]), [main])).toEqual({ kind: 'none' });
    });

    it('creates one after the last session', () => {
        const next = values({ reception: { time: '21:00', name: 'Villa', address: '', mapLink: '' } }, [main]);
        expect(change(next, [main])).toEqual({
            kind: 'create',
            input: expect.objectContaining({
                eventId: event.id,
                title: 'Δεξίωση',
                displayOrder: 1,
                isSecondary: true,
                startAt: iso('2027-07-03T21:00'),
                locationName: 'Villa',
            }),
        });
    });

    it('creates one with no date yet', () => {
        const next = values({ date: '', time: '', reception: { time: '21:00', name: '', address: '', mapLink: '' } }, [main]);
        const result = change(next, [main]);
        expect(result.kind === 'create' && Object.keys(result.input).sort()).toEqual(['displayOrder', 'eventId', 'isSecondary', 'title']);
    });

    it('puts a time before the ceremony on the next day', () => {
        const result = change(values({ reception: { ...values().reception!, time: '00:30' } }));
        expect(result).toEqual({ kind: 'update', id: 'ses-party', patch: { startAt: iso('2027-07-04T00:30'), endAt: iso('2027-07-04T05:30') } });
    });

    it("moves with the ceremony's day, keeping its place", () => {
        const result = change(values({ date: '2027-07-10' }));
        expect(result).toEqual({ kind: 'update', id: 'ses-party', patch: { startAt: iso('2027-07-10T21:30'), endAt: iso('2027-07-11T02:30') } });
    });

    it('changes only the place when only the place changed', () => {
        const result = change(values({ reception: { time: '21:30', name: 'Garden', address: 'Road 2', mapLink: '' } }));
        expect(result.kind === 'update' && result.patch).toMatchObject({ locationName: 'Garden', locationAddress: 'Road 2' });
        expect(result.kind === 'update' && result.patch).not.toHaveProperty('startAt');
    });

    it('deletes an unticked one', () => {
        expect(change(values({ reception: null }))).toEqual({ kind: 'delete', id: 'ses-party' });
    });
});

describe('draftEvent', () => {
    const draw = (next: SetupEventValues, sessions = both) => {
        const draft = draftEvent(event, sessions, next, { reception: 'Δεξίωση', deadline: '' });
        return { draft, details: feedEventDetails(feedEventData(draft)) };
    };

    it('shows what is typed', () => {
        const { draft, details } = draw(values({ names: ['Άννα', 'Νίκος'], date: '2027-08-01', ceremony: { name: 'Chapel', address: '', mapLink: '' } }));
        expect(draft.title).toBe('Άννα & Νίκος');
        expect(toDatetimeLocalValue(draft.schedule.startAt)).toBe('2027-08-01T18:00');
        expect(details.places.map((place) => [place.name, place.art])).toEqual([
            ['Chapel', 'ceremony'],
            ['Villa', 'reception'],
        ]);
    });

    it('shows a reception being added and hides one being removed', () => {
        const added = draw(values({ reception: { time: '21:00', name: 'Garden', address: '', mapLink: '' } }, [main]), [main]);
        expect(added.details.places.map((place) => place.name)).toEqual(['Church', 'Garden']);
        expect(draw(values({ reception: null })).details.places.map((place) => place.name)).toEqual(['Church']);
    });

    it("keeps the event's title and date while the fields are empty", () => {
        const { draft } = draw(values({ names: ['', ''], date: '' }));
        expect(draft.title).toBe('Μαρία & Γιάννης');
        expect(draft.schedule.startAt).toBe(event.schedule.startAt);
    });

    it('has the reply-by date as it will be saved, and the saved one while the field is empty', () => {
        const saved = { ...event, schedule: { ...event.schedule, rsvpDeadline: iso('2027-06-01T12:00') } };
        const drawn = (deadline: string) => draftEvent(saved, both, values({}), { reception: 'Δεξίωση', deadline }).schedule.rsvpDeadline;
        expect(drawn('2027-06-10')).toBe(iso('2027-06-10T23:59'));
        expect(drawn('')).toBe(iso('2027-06-01T12:00'));
    });
});

describe('reply-by date', () => {
    const on = (rsvpDeadline: string | null) => ({ schedule: { ...event.schedule, rsvpDeadline } });

    it('is the end of the picked day', () => {
        expect(deadlinePatch(on(null), '2027-06-01')).toEqual({ rsvpDeadline: iso('2027-06-01T23:59') });
    });

    it("stays before the start on the event's own day", () => {
        expect(deadlinePatch(on(null), '2027-07-03')).toEqual({ rsvpDeadline: iso('2027-07-03T17:59') });
    });

    it('sends nothing for the day it already has, whatever its time, or an empty field', () => {
        const event = on(iso('2027-06-01T12:00'));
        expect(readDeadline(event)).toBe('2027-06-01');
        expect(deadlinePatch(event, '2027-06-01')).toEqual({});
        expect(deadlinePatch(event, '')).toEqual({});
    });
});

describe('an event that is not a wedding', () => {
    const baptism = { ...event, eventType: 'BAPTISM' as const, title: 'Άννα & Μαρία' };
    const graduation = { ...event, eventType: 'GRADUATION' as const, title: 'Αποφοίτηση' };

    it('has one name, whole even with an "&"', () => {
        const { names } = readEventValues(baptism, both);
        expect(names).toEqual(['Άννα & Μαρία', '']);
        expect(namesPatch(baptism, names)).toEqual({});
        expect(namesPatch(baptism, ['Αλέξανδρος', ''])).toEqual({ title: 'Αλέξανδρος' });
        expect(namesPatch(baptism, [' ', ''])).toEqual({});
    });

    it("shows a baptism's reception, and leaves a graduation's dinner alone", () => {
        expect(readEventValues(baptism, both).reception).toMatchObject({ name: 'Villa' });
        const typed = readEventValues(graduation, both);
        expect(typed.reception).toBeNull();
        expect(receptionChange(graduation, both, typed, 'Reception')).toEqual({ kind: 'none' });
        const drawn = draftEvent(graduation, both, typed, { reception: 'Reception', deadline: '' });
        expect(drawn.sessions?.map((session) => session.locationName)).toEqual(['Church', 'Villa']);
    });
});

describe('newReceptionTime', () => {
    it.each([
        ['WEDDING', '18:00', '21:00'],
        ['BAPTISM', '11:30', '14:00'],
        ['BAPTISM', '14:00', '21:00'],
        ['BAPTISM', '18:00', '21:00'],
        ['BAPTISM', '', '14:00'],
        ['GRADUATION', '18:00', ''],
    ])('%s at %s', (type, ceremony, expected) => {
        expect(newReceptionTime(type, ceremony)).toBe(expected);
    });
});
