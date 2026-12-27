import { isoParts } from '@/lib/invitation/dateDisplay';

// Add-to-calendar links for an invitation's date (old live-preview-runtime).
// A time as written ("2027-05-09T20:00") is floating, with no time zone. An
// exact moment ("…T20:00:00+03:00", "…T17:00:00Z") is given in UTC, so it is
// the same moment for a guest abroad. The event lasts two hours.

const DURATION_HOURS = 2;

type Parts = NonNullable<ReturnType<typeof isoParts>>;

const HAS_ZONE = /T.*(Z|[+-]\d{2}:\d{2})$/;

// The start, and what every time ends in: "Z" for UTC.
function readStart(iso: string): { start: Parts; zone: string } | undefined {
    if (!HAS_ZONE.test(iso)) {
        const start = isoParts(iso);
        return start && { start, zone: '' };
    }
    const moment = new Date(iso);
    const start = Number.isNaN(moment.getTime()) ? undefined : isoParts(moment.toISOString());
    return start && { start, zone: 'Z' };
}

const pad = (value: number) => String(value).padStart(2, '0');

// The parts `hours` later, rolling over into the next day when needed.
function later(parts: Parts, hours: number): Parts {
    const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour + hours, parts.minute));
    return {
        year: date.getUTCFullYear(),
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        hour: date.getUTCHours(),
        minute: date.getUTCMinutes(),
    };
}

const dayOf = (parts: Parts) => `${parts.year}${pad(parts.month)}${pad(parts.day)}`;
const stamp = (parts: Parts) => `${dayOf(parts)}T${pad(parts.hour)}${pad(parts.minute)}00`;
const isoStamp = (parts: Parts) => `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}:00`;

export type CalendarLinks = { google: string; outlook: string; yahoo: string };

export function calendarLinks(iso: string, title: string): CalendarLinks | undefined {
    const read = readStart(iso);
    if (!read) return undefined;
    const { start, zone } = read;
    const end = later(start, DURATION_HOURS);
    const text = encodeURIComponent(title);
    return {
        google: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${stamp(start)}${zone}/${stamp(end)}${zone}`,
        outlook: `https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=${text}&startdt=${encodeURIComponent(isoStamp(start) + zone)}&enddt=${encodeURIComponent(isoStamp(end) + zone)}`,
        yahoo: `https://calendar.yahoo.com/?v=60&view=d&type=20&title=${text}&st=${stamp(start)}${zone}&dur=0200`,
    };
}

// The .ics file Apple Calendar opens.
export function calendarIcs(iso: string, title: string): string | undefined {
    const read = readStart(iso);
    if (!read) return undefined;
    const { start, zone } = read;
    const summary = title.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, '\\n');
    return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        `DTSTART:${stamp(start)}${zone}`,
        `DTEND:${stamp(later(start, DURATION_HOURS))}${zone}`,
        `SUMMARY:${summary}`,
        'END:VEVENT',
        'END:VCALENDAR',
    ].join('\r\n');
}
