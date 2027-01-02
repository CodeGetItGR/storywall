import type { EventHostResponseDto, EventModuleResponseDto, EventStatus, ModuleKey } from '@/lib/api/types';
import { routes } from '@/lib/routes';

export function isEventWritable(status: EventStatus | null | undefined): boolean {
    return status === 'ACTIVE';
}

// The host with the lowest displayOrder created the event — deletion is
// gated to that one host even though co-hosts can do almost everything
// else. See event-deletion-fe-integration.md §2.
export function getPrimaryHostMemberId(hosts: EventHostResponseDto[]): string | null {
    if (hosts.length === 0) return null;
    return [...hosts].sort((a, b) => a.displayOrder - b.displayOrder)[0].memberId;
}

export function isPrimaryHost(hosts: EventHostResponseDto[], memberId: string | null | undefined): boolean {
    if (!memberId) return false;
    return getPrimaryHostMemberId(hosts) === memberId;
}

// deletedAt is the one signal for every soft-delete kind (OTP deletion,
// withdrawal, coverage expiry). status stays ACTIVE, so never gate on it.
// See soft-deleted-events-fe-integration.md §1.
export function isEventDeleted(event: { deletedAt: string | null } | null | undefined): boolean {
    return event?.deletedAt !== null && event?.deletedAt !== undefined;
}

// A host of a deleted event keeps exactly three destinations: the reduced
// manage page, and the download-only gallery and wishbook. Exact match only —
// nested routes like /manage/qr or /tools/gallery/qr are write surfaces.
export function isDeletedEventRouteAllowed(pathname: string, eventId: string): boolean {
    const allowed = [routes.events.manage(eventId), routes.events.tools.gallery(eventId), routes.events.tools.wishbook(eventId)];
    return allowed.includes(pathname);
}

// The backend marks every module unavailable the moment deletedAt is set
// (writes are closed), but reads still work — so a deleted event's gallery
// and wishbook are reachable when the host had the module enabled, not when
// it is "available". See soft-deleted-events-fe-integration.md §2–3.
// A suspended StoryWall has no readable module at all (the backend refuses
// every module read with 4015), and that includes a closed one, which is also
// deleted and so would otherwise fall back to isEnabled.
export function readableModuleKeys(
    event: { deletedAt: string | null; suspended?: boolean; modules: EventModuleResponseDto[] } | null | undefined,
): Set<ModuleKey> {
    if (!event || event.suspended) return new Set();
    const deleted = isEventDeleted(event);
    return new Set(event.modules.filter((module) => (deleted ? module.isEnabled : module.isAvailable)).map((module) => module.moduleKey));
}

// Whether a live event's plan includes a module right now. Use this (not
// readableModuleKeys) for surfaces that only make sense while the event can
// still be written to, such as RSVP.
export function isModuleAvailable(modules: EventModuleResponseDto[] | null | undefined, moduleKey: ModuleKey): boolean {
    return modules?.some((module) => module.moduleKey === moduleKey && module.isAvailable) ?? false;
}

// The event's schedule (sessions) is open to its host and its invitation: the Schedule module, or Save my date,
// whose invitation shows it (KAN-328). Guests still need the Schedule module for the Schedule tool.
export function hostsScheduleAvailable(modules: EventModuleResponseDto[] | null | undefined): boolean {
    return isModuleAvailable(modules, 'schedule') || isModuleAvailable(modules, 'save_my_date');
}

// The event's schedule end is in the past. Some endpoints (the theme presets and
// the theme PUT) refuse an ended event with 5144, so callers use this to not ask.
// No end, or one that doesn't parse, never counts as ended.
export function isEventEnded(event: { schedule: { endAt: string | null } }, now: number = Date.now()): boolean {
    const endAt = event.schedule.endAt;
    if (!endAt) return false;
    const end = Date.parse(endAt);
    return Number.isFinite(end) && end < now;
}

export type EventCardStatus = 'suspended' | 'deleting' | 'draft' | 'ended';

// The one state worth flagging on an event card, or null for a normal live
// event. The most pressing state wins when several apply.
export function eventCardStatus(
    event: { status: EventStatus; suspended?: boolean; deletedAt: string | null; schedule: { endAt: string | null } },
    now: number = Date.now(),
): EventCardStatus | null {
    if (event.suspended) return 'suspended';
    if (isEventDeleted(event)) return 'deleting';
    if (event.status === 'DRAFT') return 'draft';
    if (isEventEnded(event, now)) return 'ended';
    return null;
}

// Marking a song played is a write: the backend wants the event live (ACTIVE) and the playlist module available.
// Reading the leaderboard only needs the module readable.
export function canMarkSongsPlayed(
    event: { status: EventStatus; deletedAt: string | null; suspended?: boolean; modules: EventModuleResponseDto[] } | null | undefined,
): boolean {
    if (!event || event.suspended || isEventDeleted(event)) return false;
    return isEventWritable(event.status) && isModuleAvailable(event.modules, 'playlist');
}
