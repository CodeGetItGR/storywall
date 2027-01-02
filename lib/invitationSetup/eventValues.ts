import type {
    EventDetailResponseDto,
    EventPatchDto,
    EventResponseDto,
    EventSessionPatchDto,
    EventSessionRequestDto,
    EventSessionResponseDto,
} from '@/lib/api/types';
import { datetimeLocalValueToIso, joinDatetimeLocalValue, splitDatetimeLocalValue, toDatetimeLocalValue } from '@/lib/datetime';
import { documentLink } from '@/lib/invitation/documentLink';
import { splitNames } from '@/lib/invitation/eventLinks';
import { mapsUrl, ownMapLink } from '@/lib/invitation/mapLinks';
import { isCouple, setupConfig } from '@/lib/invitationSetup/config';

// What the setup wizard's first steps fill in on the event itself. The ceremony is the event's own date and place (the
// main session mirrors them); the reception is its secondary session. Nothing here is a second copy: values are read
// from the event and sent back to it. Times are the device's own, as in the event's settings.

// mapLink: the host's own map link as typed; empty while the map searches for the name and address.
export type SetupPlace = { name: string; address: string; mapLink: string };
export type SetupReception = SetupPlace & { time: string };

export type SetupEventValues = {
    // The couple's two, or the event's whole title and nothing (SetupConfig.couple).
    names: readonly [string, string];
    // YYYY-MM-DD and HH:mm; empty when the event has none.
    date: string;
    time: string;
    ceremony: SetupPlace;
    // null: no reception.
    reception: SetupReception | null;
};

const EVENING = '21:00';

type SetupEvent = Pick<EventDetailResponseDto, 'id' | 'eventType' | 'title' | 'schedule' | 'location'>;

// null too on an event type whose second session is something else, such as a graduation's dinner.
export function receptionSession(eventType: string, sessions: readonly EventSessionResponseDto[]): EventSessionResponseDto | null {
    if (!setupConfig(eventType)?.receptionTime) return null;
    return sessions.find((session) => session.isSecondary && !session.isMain && !session.deletedAt) ?? null;
}

// When a reception ticked for the first time starts. A baptism in the afternoon has it the same evening: a time earlier
// than the ceremony's is the next day (receptionStart).
export function newReceptionTime(eventType: string, ceremonyTime: string): string {
    const time = setupConfig(eventType)?.receptionTime ?? '';
    return time && ceremonyTime >= time ? EVENING : time;
}

// Only a couple's title is two names: "Anna & Maria" can be a baptism of twins. A couple's title that isn't goes whole in
// the first field, so nothing the host wrote is lost.
export function readNames({ eventType, title }: Pick<SetupEvent, 'eventType' | 'title'>): readonly [string, string] {
    return (isCouple(eventType) ? splitNames(title) : null) ?? [title.trim(), ''];
}

export function joinNames(names: readonly [string, string]): string {
    return names.map((name) => name.trim()).filter(Boolean).join(' & ');
}

const sessionPlace = ({ locationName, locationAddress, mapsUrl: link }: EventSessionResponseDto): SetupEvent['location'] => ({
    name: locationName,
    address: locationAddress,
    mapsUrl: link,
});

function readPlace({ name, address, mapsUrl: link }: SetupEvent['location']): SetupPlace {
    return { name: name ?? '', address: address ?? '', mapLink: ownMapLink(link) };
}

export function readEventValues(event: SetupEvent, sessions: readonly EventSessionResponseDto[]): SetupEventValues {
    const start = splitDatetimeLocalValue(toDatetimeLocalValue(event.schedule.startAt));
    const reception = receptionSession(event.eventType, sessions);
    return {
        names: readNames(event),
        date: start.date,
        time: start.time,
        ceremony: readPlace(event.location),
        reception: reception && {
            time: splitDatetimeLocalValue(toDatetimeLocalValue(reception.startAt)).time,
            ...readPlace(sessionPlace(reception)),
        },
    };
}

// The start of an event that began can't change.
export function hasStarted(event: Pick<SetupEvent, 'schedule'>, now: number = Date.now()): boolean {
    const start = event.schedule.startAt ? Date.parse(event.schedule.startAt) : NaN;
    return start < now;
}

// --- Names --------------------------------------------------------------------------------------------------------

export function namesPatch(event: SetupEvent, names: SetupEventValues['names']): EventPatchDto {
    const title = joinNames(names);
    // Compared as read, so a title the fields can't show exactly isn't rewritten by just passing through.
    return title && title !== joinNames(readNames(event)) ? { title } : {};
}

// --- When and where -----------------------------------------------------------------------------------------------

// Only one of the two filled in: there is no date to save yet.
export function missingDatePart({ date, time }: Pick<SetupEventValues, 'date' | 'time'>): 'date' | 'time' | null {
    if (date && !time) return 'time';
    return time && !date ? 'date' : null;
}

// A map link that can't be one keeps the step from being saved.
export function hasBadMapLink({ ceremony, reception }: Pick<SetupEventValues, 'ceremony' | 'reception'>): boolean {
    return [ceremony, reception].some((place) => place && documentLink(place.mapLink) === null);
}

// The host's own map link stays when the name or the address changes; without one the search follows them.
function placePatch(before: SetupPlace, after: SetupPlace): { locationName?: string; locationAddress?: string; mapsUrl?: string } {
    const name = after.name.trim();
    const address = after.address.trim();
    const link = documentLink(after.mapLink) ?? after.mapLink.trim();
    if (name === before.name.trim() && address === before.address.trim() && link === before.mapLink) return {};
    return { locationName: name, locationAddress: address, mapsUrl: link || (name || address ? mapsUrl(name, address) : '') };
}

const shifted = (iso: string, byMs: number) => new Date(Date.parse(iso) + byMs).toISOString();

function startIso(values: Pick<SetupEventValues, 'date' | 'time'>): string | null {
    return datetimeLocalValueToIso(joinDatetimeLocalValue(values.date, values.time));
}

export function placeStepPatch(event: SetupEvent, values: SetupEventValues, now?: number): EventPatchDto {
    const patch: EventPatchDto = placePatch(readPlace(event.location), values.ceremony);
    const { startAt, endAt, timezone } = event.schedule;
    const typed = joinDatetimeLocalValue(values.date, values.time);
    const start = startIso(values);
    if (!start || hasStarted(event, now) || typed === toDatetimeLocalValue(startAt)) return patch;
    patch.startAt = start;
    if (!timezone) patch.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // The end keeps its distance, so it never lands before the start.
    if (startAt && endAt) patch.endAt = shifted(endAt, Date.parse(start) - Date.parse(startAt));
    return patch;
}

// The reception's start: on the ceremony's day, or the day after when its time is earlier than the ceremony's.
function receptionStart(values: SetupEventValues): string | null {
    if (!values.reception?.time || !values.date) return null;
    const day = new Date(`${values.date}T${values.reception.time}`);
    if (Number.isNaN(day.getTime())) return null;
    if (values.time && values.reception.time < values.time) day.setDate(day.getDate() + 1);
    return day.toISOString();
}

export type ReceptionChange =
    | { kind: 'none' }
    | { kind: 'create'; input: EventSessionRequestDto }
    | { kind: 'update'; id: string; patch: EventSessionPatchDto }
    | { kind: 'delete'; id: string };

// What saving the step does to the reception. title: the new session's, in the host's language.
export function receptionChange(
    event: SetupEvent,
    sessions: readonly EventSessionResponseDto[],
    values: SetupEventValues,
    title: string,
): ReceptionChange {
    const existing = receptionSession(event.eventType, sessions);
    if (!values.reception) return existing ? { kind: 'delete', id: existing.id } : { kind: 'none' };
    const startAt = receptionStart(values);
    if (!existing) {
        const place = placePatch({ name: '', address: '', mapLink: '' }, values.reception);
        return {
            kind: 'create',
            input: {
                eventId: event.id,
                title,
                displayOrder: Math.max(-1, ...sessions.map((session) => session.displayOrder)) + 1,
                isSecondary: true,
                ...(startAt ? { startAt } : {}),
                ...(place.locationName ? { locationName: place.locationName } : {}),
                ...(place.locationAddress ? { locationAddress: place.locationAddress } : {}),
                ...(place.mapsUrl ? { mapsUrl: place.mapsUrl } : {}),
            },
        };
    }
    const patch: EventSessionPatchDto = placePatch(readPlace(sessionPlace(existing)), values.reception);
    // Left alone unless the host changed the reception's time or the day: a session set elsewhere keeps its own.
    const before = readEventValues(event, sessions);
    const moved = values.reception.time !== before.reception?.time || values.date !== before.date;
    if (moved && startAt) {
        patch.startAt = startAt;
        if (existing.startAt && existing.endAt) patch.endAt = shifted(existing.endAt, Date.parse(startAt) - Date.parse(existing.startAt));
    }
    return Object.keys(patch).length > 0 ? { kind: 'update', id: existing.id, patch } : { kind: 'none' };
}

// --- The live picture ---------------------------------------------------------------------------------------------

const draftPlace = ({ name, address, mapLink }: SetupPlace): SetupEvent['location'] => ({
    name: name.trim() || null,
    address: address.trim() || null,
    mapsUrl: documentLink(mapLink) || null,
});

// The sessions as they will be once the step is saved.
function draftSessions(
    event: EventDetailResponseDto,
    sessions: readonly EventSessionResponseDto[],
    values: SetupEventValues,
    title: string,
    start: string | null,
): EventSessionResponseDto[] {
    const place = (at: SetupPlace) => {
        const drawn = draftPlace(at);
        return { locationName: drawn.name, locationAddress: drawn.address, mapsUrl: drawn.mapsUrl };
    };
    const kept = sessions
        .filter((session) => session !== receptionSession(event.eventType, sessions))
        .map((session) => (session.isMain ? { ...session, startAt: start, ...place(values.ceremony) } : session));
    if (!values.reception) return kept;
    const change = receptionChange(event, sessions, values, title);
    const base: EventSessionResponseDto = receptionSession(event.eventType, sessions) ?? {
        id: 'setup-reception',
        eventId: event.id,
        title,
        description: null,
        startAt: null,
        endAt: null,
        locationName: null,
        locationAddress: null,
        mapsUrl: null,
        displayOrder: change.kind === 'create' ? change.input.displayOrder : sessions.length,
        isMain: false,
        isSecondary: true,
        rsvpEnabled: false,
        createdAt: event.createdAt,
        deletedAt: null,
    };
    const startAt = (change.kind === 'create' ? change.input.startAt : change.kind === 'update' ? change.patch.startAt : null) ?? base.startAt;
    return [...kept, { ...base, startAt, ...place(values.reception) }];
}

// The event with what is typed in the wizard, for the picture only. Never sent. reception: the new session's title.
// deadline: the reply-by day; an empty one keeps the saved date, as saving does.
export function draftEvent(
    event: EventDetailResponseDto,
    sessions: readonly EventSessionResponseDto[],
    values: SetupEventValues,
    { reception, deadline }: { reception: string; deadline: string },
): EventDetailResponseDto {
    const start = startIso(values) ?? event.schedule.startAt;
    return {
        ...event,
        title: joinNames(values.names) || event.title,
        schedule: {
            ...event.schedule,
            ...deadlinePatch(event, deadline),
            startAt: start,
            timezone: event.schedule.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        location: draftPlace(values.ceremony),
        sessions: draftSessions(event, sessions, values, reception, start),
    };
}

// The event as a save answered it, for the wizard to go on from: flat from the server, whole from a writer.
export function savedEventValues<T extends SetupEvent>(event: T, saved: EventResponseDto | EventDetailResponseDto): T {
    if ('schedule' in saved) return { ...event, title: saved.title, schedule: saved.schedule, location: saved.location };
    const { startAt, endAt, timezone, rsvpDeadline } = saved;
    return {
        ...event,
        title: saved.title,
        schedule: { ...event.schedule, startAt, endAt, timezone, rsvpDeadline },
        location: { name: saved.locationName, address: saved.locationAddress, mapsUrl: saved.mapsUrl },
    };
}

// --- The reply-by date ---------------------------------------------------------------------------------------------

export function readDeadline(event: Pick<SetupEvent, 'schedule'>): string {
    return splitDatetimeLocalValue(toDatetimeLocalValue(event.schedule.rsvpDeadline)).date;
}

// The end of the picked day; on the event's own day, a minute before it starts, since replies close before then.
export function deadlinePatch(event: Pick<SetupEvent, 'schedule'>, date: string): EventPatchDto {
    if (!date || date === readDeadline(event)) return {};
    const end = new Date(`${date}T23:59`).getTime();
    if (Number.isNaN(end)) return {};
    const start = event.schedule.startAt ? Date.parse(event.schedule.startAt) : Number.POSITIVE_INFINITY;
    return { rsvpDeadline: new Date(Math.min(end, start - 60_000)).toISOString() };
}
