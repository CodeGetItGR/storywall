import type { EventDetailResponseDto } from '@/lib/api/types';
import { hostsScheduleAvailable, isModuleAvailable } from '@/lib/eventLifecycle';
import type { EventFieldSource, InvitationEventData } from '@/lib/invitation/eventLinks';
import { routes } from '@/lib/routes';

// The editor's copy of what the public page gets as `event` (guestwall-be InvitationPublicationService): the same
// fields, from the event's own detail. `joinUrl` is the event's general guest link, when the host's side has it.
export function invitationEventDataFromDetail(event: EventDetailResponseDto, joinUrl: string | null = null): InvitationEventData {
    const has = (key: 'rsvp' | 'schedule' | 'posts') => isModuleAvailable(event.modules, key);
    const cover = event.coverMedia;
    return {
        eventType: event.eventType,
        title: event.title,
        // Only a lite event has no date or time zone, and then nothing here is shown in one.
        timezone: event.schedule.timezone ?? 'UTC',
        startAt: event.schedule.startAt || null,
        rsvp: has('rsvp') ? { deadline: event.schedule.rsvpDeadline } : null,
        cover: cover && cover.mediaType === 'IMAGE' ? { mediaId: cover.id, width: cover.width, height: cover.height } : null,
        location: { name: event.location.name, address: event.location.address, mapsUrl: event.location.mapsUrl },
        sessions:
            hostsScheduleAvailable(event.modules) && event.sessions
                ? event.sessions
                      .filter((session) => !session.deletedAt)
                      .map((session) => ({
                          id: session.id,
                          title: session.title,
                          description: session.description,
                          startAt: session.startAt,
                          locationName: session.locationName,
                          locationAddress: session.locationAddress ?? null,
                          mapsUrl: session.mapsUrl,
                          displayOrder: session.displayOrder,
                          isMain: session.isMain,
                          isSecondary: session.isSecondary,
                      }))
                : null,
        joinUrl: has('posts') ? joinUrl : null,
    };
}

// A page, or what opens the value's sheet in place when the event has no pages yet.
export type EventFieldLink = string | (() => void);

// Where the host changes each value the invitation takes from its event (KAN-84). Undefined: nowhere from here.
// otherPlace: a place that isn't the event's own, such as the reception's, when it is changed somewhere else than the rest.
export type EventFieldLinks = Readonly<Record<EventFieldSource, EventFieldLink | undefined> & { otherPlace?: EventFieldLink }>;

export function eventFieldLinks(eventId: string): EventFieldLinks {
    return {
        settings: routes.events.manage(eventId, { tab: 'settings' }),
        rsvp: routes.events.manage(eventId, { tab: 'rsvp' }),
        schedule: routes.events.tools.schedule(eventId),
    };
}

// The URLs the editor draws the event's photos with: the cover, from the same detail.
export function eventImageUrls(event: EventDetailResponseDto | undefined): Record<string, string> {
    const cover = event?.coverMedia;
    return cover?.mediaUrl ? { [cover.id]: cover.mediaUrl } : {};
}
