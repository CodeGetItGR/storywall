import { type EventFieldSource, hasReceptionPlaces, type InvitationEventData, type InvitationEventSession } from '@/lib/invitation/eventLinks';
import { mapsUrl } from '@/lib/invitation/mapLinks';

// One place the feed's Places section lists (KAN-293): the sessions held there, in schedule order, and the place.
// sessions is empty for the event's own place.
export type EventPlace = {
    key: string;
    sessions: string[];
    name: string;
    address: string;
    mapUrl: string;
    // Where the host changes it: the schedule for a session's place, the event's settings for its own.
    source: EventFieldSource;
    // Which of the design's place pictures it shows. None: no picture.
    art?: PlaceArt;
    // The picture doesn't say what is held there (it does on weddings and baptisms), so the sessions are always named.
    namesSessions?: true;
    // The ceremony's place, when the reception is held there too (weddings and baptisms only).
    withReception?: true;
    // Only other sessions are held there, not the main one, whose place is the event's own.
    otherSession?: true;
};

export type PlaceArt = 'ceremony' | 'welcome' | 'reception';

// Two sessions are at the same place when their name and address read the same, whatever the case or spaces.
function placeKey(name: string, address: string): string {
    return `${name}|${address}`.toLowerCase().replace(/\s+/g, ' ').trim();
}

// The schedule's order: by start time, as the timeline draws them; sessions without a time after, in the event's order.
function scheduleOrder(sessions: readonly InvitationEventSession[]): InvitationEventSession[] {
    const start = (session: InvitationEventSession) => (session.startAt ? Date.parse(session.startAt) : Number.MAX_SAFE_INTEGER);
    return [...sessions].sort((a, b) => start(a) - start(b) || a.displayOrder - b.displayOrder);
}

function place(name: string | null, address: string | null, map: string | null): Omit<EventPlace, 'key' | 'sessions' | 'source'> | null {
    const cleanName = name?.trim() ?? '';
    const cleanAddress = address?.trim() ?? '';
    if (!cleanName && !cleanAddress) return null;
    return { name: cleanName, address: cleanAddress, mapUrl: map?.trim() || mapsUrl(cleanName, cleanAddress) };
}

// Every session that has a place, in schedule order, each place once with the names of the sessions held there. With
// no session at a place (or no schedule), the event's own place; nothing when the event has none either. The main
// session mirrors the event's place, so the event's address stands in for one the session doesn't have.
// pictured: each place has one of the design's pictures. A Save my date theme's are a church and a reception, so only
// weddings and baptisms get them; the default look (KAN-346) has a set for every kind of event.
export function eventPlaces(event: InvitationEventData, pictured = hasReceptionPlaces(event.eventType)): EventPlace[] {
    const places = sessionPlaces(event);
    return pictured ? withPlaceArt(places, event) : places;
}

function sessionPlaces(event: InvitationEventData): EventPlace[] {
    const places = new Map<string, EventPlace>();
    for (const session of scheduleOrder(event.sessions ?? [])) {
        const found = sessionPlace(session, event);
        if (!found) continue;
        const key = placeKey(found.name, found.address);
        const known = places.get(key);
        const title = session.title.trim();
        if (known) {
            if (session.isMain) delete known.otherSession;
            if (title && !known.sessions.includes(title)) known.sessions.push(title);
        } else {
            places.set(key, {
                ...found,
                key,
                sessions: title ? [title] : [],
                source: 'schedule',
                ...(!session.isMain && { otherSession: true as const }),
            });
        }
    }
    if (places.size > 0) return [...places.values()];
    const own = place(event.location.name, event.location.address, event.location.mapsUrl);
    return own ? [{ ...own, key: placeKey(own.name, own.address), sessions: [], source: 'settings' }] : [];
}

// A session's place. The main session mirrors the event's place, so the event's address stands in for one it lacks.
function sessionPlace(session: InvitationEventSession, event: InvitationEventData) {
    const address = session.locationAddress ?? (session.isMain ? event.location.address : null);
    return place(session.locationName, address, session.mapsUrl);
}

// The key of the place listed for a session (the one sessionPlaces gave it), else null.
function sessionPlaceKey(session: InvitationEventSession | undefined, event: InvitationEventData, places: readonly EventPlace[]): string | null {
    const found = session && sessionPlace(session, event);
    if (!found) return null;
    const key = placeKey(found.name, found.address);
    return places.some((item) => item.key === key) ? key : null;
}

// The ceremony's picture on the main session's place, the reception's on the secondary session's, the welcome's on
// any other. Without those sessions, the first place is the ceremony and the last the reception.
function withPlaceArt(places: EventPlace[], event: InvitationEventData): EventPlace[] {
    const sessions = event.sessions ?? [];
    const ceremony =
        sessionPlaceKey(
            sessions.find((item) => item.isMain),
            event,
            places,
        ) ??
        places[0]?.key ??
        null;
    const secondary = sessionPlaceKey(
        sessions.find((item) => item.isSecondary),
        event,
        places,
    );
    const last = places.at(-1)?.key ?? null;
    const reception = secondary && secondary !== ceremony ? secondary : last !== ceremony ? last : null;
    const original = hasReceptionPlaces(event.eventType);
    return places.map((item) => ({
        ...item,
        ...(!original && { namesSessions: true as const }),
        ...(original && secondary !== null && secondary === ceremony && item.key === ceremony && { withReception: true as const }),
        art: item.key === ceremony ? 'ceremony' : item.key === reception ? 'reception' : 'welcome',
    }));
}
