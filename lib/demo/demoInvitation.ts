import type { EventDetailResponseDto, FeedLayoutDto, ModuleKeyConvention, PublicFeedDto, QrLinkResolutionDto } from '@/lib/api/types';
import type { DemoSession } from '@/lib/demo/demoSession';
import { isEventWritable, isModuleAvailable } from '@/lib/eventLifecycle';
import { eventImageUrls, invitationEventDataFromDetail } from '@/lib/invitation/eventData';
import type { InvitationRsvpSession } from '@/lib/invitation/eventLinks';
import { isFeedModeSectionType, type SectionType } from '@/lib/invitation/sections';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

// Whether the demo event has a designed invitation to show. Without one, or from a backend that doesn't send it yet,
// the demo keeps the feed it always had.
export function hasDemoInvitation(session: Pick<DemoSession, 'feedLayout' | 'db' | 'eventId'>): boolean {
    return session.feedLayout !== null && isModuleAvailable(session.db.get('events', session.eventId)?.modules, SAVE_MY_DATE_MODULE_KEY);
}

type RawSection = { id?: unknown; type?: unknown; name?: unknown; visible?: unknown; membersOnly?: unknown; data?: { module?: unknown } };

function sectionsOf(layout: FeedLayoutDto): RawSection[] {
    const sections = (layout.document as { sections?: unknown } | null)?.sections;
    return Array.isArray(sections) ? (sections as RawSection[]) : [];
}

// As the backend cuts the layout for a guest with no account (guestwall-be FeedLayoutRules.forPublic): Social Feed's
// sections are left out, and a members-only one is only its id, type and name.
function publicLayout(layout: FeedLayoutDto): FeedLayoutDto {
    const sections = sectionsOf(layout)
        .filter(({ type }) => !isFeedModeSectionType(type as SectionType))
        .map((section) => {
            if (section.membersOnly !== true) return section;
            const { id, type, name, visible } = section;
            return { id, type, name, visible: visible !== false, membersOnly: true };
        });
    return { ...layout, document: { ...(layout.document as object), sections } };
}

// Save my date, and the module of each shown module block: what the public read says about the plan.
function shownModules(layout: FeedLayoutDto): ModuleKeyConvention[] {
    const blocks = sectionsOf(layout).filter((section) => section.type === 'feedModule' && section.visible !== false);
    return [SAVE_MY_DATE_MODULE_KEY, ...blocks.map((section) => section.data?.module as ModuleKeyConvention)];
}

function rsvpSessions(event: EventDetailResponseDto): InvitationRsvpSession[] {
    if (!isModuleAvailable(event.modules, 'schedule')) return [];
    return (event.sessions ?? [])
        .filter((session) => session.rsvpEnabled && !session.deletedAt)
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map(({ id, title, startAt }) => ({ id, title, startAt }));
}

// What GET /api/public/feed/{token} would answer for the demo event. The real one refuses a demo's links.
export function demoPublicFeed(event: EventDetailResponseDto, layout: FeedLayoutDto): PublicFeedDto {
    const data = invitationEventDataFromDetail(event);
    const showsDescription = sectionsOf(layout).some(
        (section) => section.type === 'feedDescription' && section.visible !== false && section.membersOnly !== true,
    );
    return {
        layout: publicLayout(layout),
        event: { ...data, rsvp: data.rsvp && { ...data.rsvp, sessions: rsvpSessions(event) } },
        description: showsDescription ? event.description : null,
        endAt: event.schedule.endAt,
        wallTheme: event.theme ?? null,
        imageUrls: eventImageUrls(event),
        rsvpOpen: data.rsvp !== null && isEventWritable(event.status),
        modules: shownModules(layout).filter((key) => isModuleAvailable(event.modules, key)),
        createdAt: event.createdAt,
    };
}

// The join link's lookup the guest's page reads beside its feed.
export function demoInvitationResolution(event: EventDetailResponseDto): QrLinkResolutionDto {
    return {
        status: 'ACTIVE',
        targetType: 'EVENT_JOIN',
        eventId: event.id,
        eventTitle: event.title,
        eventSubtitle: event.subtitle,
        coverMedia: event.coverMedia,
        uploadFrame: event.uploadFrame,
        theme: event.theme,
    };
}
