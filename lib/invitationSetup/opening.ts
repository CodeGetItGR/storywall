import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable, isPrimaryHost } from '@/lib/eventLifecycle';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { setupConfig } from '@/lib/invitationSetup/config';
import { routes } from '@/lib/routes';

// Whether the setup wizard was closed, or gone through to the end. On the event itself (its free-form brandingSettings),
// so it holds on every device and for every host.
export type SetupMarker = 'closed' | 'done';

const MARKER_KEY = 'invitationSetup';
// The same mark on this device, for when the event couldn't be saved.
const DEVICE_KEY = 'storywall.invitationSetup';

type MarkedEvent = Pick<EventDetailResponseDto, 'id' | 'brandingSettings'>;

const asMarker = (value: unknown): SetupMarker | null => (value === 'closed' || value === 'done' ? value : null);

function readDevice(): Record<string, unknown> {
    try {
        const raw = JSON.parse(window.localStorage.getItem(DEVICE_KEY) ?? 'null') as unknown;
        return raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    } catch {
        return {};
    }
}

export function setupMarker(event: MarkedEvent): SetupMarker | null {
    return asMarker(event.brandingSettings?.[MARKER_KEY]) ?? asMarker(readDevice()[event.id]);
}

export function rememberSetupOnDevice(eventId: string, marker: SetupMarker): void {
    try {
        window.localStorage.setItem(DEVICE_KEY, JSON.stringify({ ...readDevice(), [eventId]: marker }));
    } catch {
        // Storage blocked: only the event's own mark counts.
    }
}

// The event's settings with the mark, whole: the server replaces the map. null when there is nothing to change; a
// wizard once finished stays finished.
export function markedSettings(event: MarkedEvent, marker: SetupMarker): Record<string, unknown> | null {
    const settings = event.brandingSettings ?? {};
    const current = asMarker(settings[MARKER_KEY]);
    if (current === marker || current === 'done') return null;
    return { ...settings, [MARKER_KEY]: marker };
}

export function isNewSetupEvent({ createdAt }: Pick<EventDetailResponseDto, 'createdAt'>): boolean {
    return Date.parse(createdAt) >= Date.parse(EVERY_SECTION_SINCE);
}

// Opens by itself: a new event, of a type that has the wizard, whose hosts never closed or finished it.
export function opensByItself(event: MarkedEvent & Pick<EventDetailResponseDto, 'eventType' | 'createdAt'>): boolean {
    return setupConfig(event.eventType) !== null && isNewSetupEvent(event) && setupMarker(event) === null;
}

type RoleAskedEvent = MarkedEvent & Pick<EventDetailResponseDto, 'eventType' | 'createdAt' | 'modules' | 'hosts'>;

// Whether the wizard is where this host is asked for their role, so the feed's role pop-up stays away (owner, 2026-12-26).
// It opens for the first host to see the feed, almost always the main one: a co-host who comes after it was closed never saw
// it, and gets the pop-up.
export function guideAsksRole(event: RoleAskedEvent, memberId: string | null): boolean {
    if (setupConfig(event.eventType) === null || !isNewSetupEvent(event) || !isModuleAvailable(event.modules, 'save_my_date')) return false;
    return setupMarker(event) === null || isPrimaryHost(event.hosts, memberId);
}

// ?setup=1 on the feed opens the wizard again (the Overview's button). Read once and replaced away, as ?edit=blocks.
const SETUP_PARAM = 'setup';

export function setupHref(eventId: string): string {
    return `${routes.events.feed(eventId)}?${SETUP_PARAM}=1`;
}

export function isSetupRequest(search: Pick<URLSearchParams, 'get'>): boolean {
    return search.get(SETUP_PARAM) === '1';
}

export function withoutSetupParam(pathname: string, search: string): string {
    const params = new URLSearchParams(search);
    params.delete(SETUP_PARAM);
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
}
