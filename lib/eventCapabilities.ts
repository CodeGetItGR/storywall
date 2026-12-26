import type { EventCapabilitiesDto, EventDetailResponseDto, EventModuleResponseDto } from '@/lib/api/types';
import { isEventDeleted, isModuleAvailable } from '@/lib/eventLifecycle';
import { routes } from '@/lib/routes';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

type CapabilitiesInput = Pick<EventDetailResponseDto, 'id' | 'status' | 'deletedAt' | 'suspended' | 'capabilities' | 'modules'>;

export type LiteModulePage = 'gallery' | 'wishbook';

// What an event can do, as the backend works it out. A suspended event shows only the suspended view, so it
// has none. A demo snapshot taken before the backend sent them is a full event, which always has a date.
export function eventCapabilities(event: Pick<CapabilitiesInput, 'capabilities' | 'suspended'> | null | undefined): EventCapabilitiesDto | null {
    if (!event || event.suspended) return null;
    return event.capabilities ?? FULL_CAPABILITIES;
}

const FULL_CAPABILITIES: EventCapabilitiesDto = {
    kind: 'FULL',
    home: 'FEED',
    takesGuests: true,
    hasSchedule: true,
    showsDetailsSettings: true,
    showsShareLinks: true,
    showsGuestCode: false,
    guestCodeActions: [],
};

// A live lite event: draft and deleted ones keep their own guards and open on manage.
export function isLiveLiteEvent(event: CapabilitiesInput | null | undefined): boolean {
    if (!event || event.status === 'DRAFT' || isEventDeleted(event)) return false;
    return eventCapabilities(event)?.kind === 'LITE';
}

// A Wishbook, QR or Bundle event: lite, and it opens on its wishbook or photo gallery page.
export function hasLitePageHome(event: Pick<CapabilitiesInput, 'capabilities' | 'suspended'>): boolean {
    const capabilities = eventCapabilities(event);
    return capabilities?.kind === 'LITE' && capabilities.home !== 'MANAGE';
}

// Whether the host is offered the date and place (Settings, the Overview's date, the help steps). A Wishbook, QR
// or Bundle event never is, even when its plan also has Save my date: they stay on the event, just not offered.
// A Save my date–only event keeps them for its invitation (KAN-328).
export function offersDateAndPlace(event: Pick<CapabilitiesInput, 'capabilities' | 'suspended'>): boolean {
    if (hasLitePageHome(event)) return false;
    return eventCapabilities(event)?.showsDetailsSettings ?? true;
}

// Sold as an invitation alone: Save my date without the feed (posts).
export function isInvitationOnly(event: Pick<CapabilitiesInput, 'capabilities' | 'suspended' | 'modules'>): boolean {
    return isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY) && eventCapabilities(event)?.takesGuests === false;
}

// The module pages a lite event has: the gallery and/or the wishbook it paid for. The Bundle has both.
export function liteModulePages(modules: EventModuleResponseDto[]): LiteModulePage[] {
    const pages: LiteModulePage[] = [];
    for (const page of ['gallery', 'wishbook'] as const) {
        if (modules.some((module_) => module_.moduleKey === page && module_.isEnabled)) pages.push(page);
    }
    return pages;
}

// Where "home" goes for an event: draft and deleted events have no feed and land on manage, every other
// event on the page its capabilities name.
export function eventHomeHref(event: CapabilitiesInput): string {
    if (event.status === 'DRAFT' || isEventDeleted(event)) return routes.events.manage(event.id);
    switch (eventCapabilities(event)?.home) {
        case 'GALLERY':
            return routes.events.tools.gallery(event.id);
        case 'WISHBOOK':
            return routes.events.tools.wishbook(event.id);
        case 'MANAGE':
            // Sold as an invitation alone: the invitation is its home.
            return isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY) ? routes.events.feed(event.id) : routes.events.manage(event.id);
        default:
            return routes.events.feed(event.id);
    }
}

// Routes a live lite event's host can use: its module pages, manage, a QR card, the plan pages and checkout. With Save
// my date also the invitation (the feed), its places and schedule, its link, and its replies' reports with RSVP.
// Everything else goes home. Sibling of isDeletedEventRouteAllowed.
export function isLiteEventRouteAllowed(pathname: string, event: CapabilitiesInput): boolean {
    const id = event.id;
    const exact = [routes.events.manage(id)];
    for (const page of liteModulePages(event.modules)) exact.push(routes.events.tools[page](id));
    if (isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY)) {
        exact.push(
            routes.events.feed(id),
            routes.events.location(id),
            routes.events.location(id, 'main'),
            routes.events.location(id, 'secondary'),
            // The host fills in the schedule the invitation shows (KAN-328).
            routes.events.tools.schedule(id),
        );
        // The only place a live event's gift account is set.
        if (isModuleAvailable(event.modules, 'wishlist')) exact.push(routes.events.tools.gifts(id));
    }
    if (eventCapabilities(event)?.showsShareLinks) exact.push(routes.events.invitationsQr(id));
    if (exact.includes(pathname)) return true;

    const qrCard = /^\/manage\/qr\/[^/]+\/card$/;
    const base = routes.events.manage(id).replace(/\/manage$/, '');
    const rest = pathname.startsWith(base) ? pathname.slice(base.length) : null;
    if (rest === null) return false;
    if (rest.startsWith('/manage/rsvp/reports/')) return isModuleAvailable(event.modules, 'rsvp');
    return qrCard.test(rest) || rest.startsWith('/settings/') || rest.startsWith('/checkout/');
}
