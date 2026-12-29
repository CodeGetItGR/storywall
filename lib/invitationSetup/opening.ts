import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { EVERY_SECTION_SINCE } from '@/lib/feedStarterSections';
import { setupConfig } from '@/lib/invitationSetup/config';
import { routes } from '@/lib/routes';

// Whether the setup wizard was closed, or gone through to the end. On the event itself (its free-form brandingSettings),
// so it holds on every device and for every host.
export type SetupMarker = 'closed' | 'done';

const MARKER_KEY = 'invitationSetup';
// The members it asked for their role.
const ASKED_KEY = 'invitationSetupAsked';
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

function askedMembers({ brandingSettings }: MarkedEvent): string[] {
    const asked = brandingSettings?.[ASKED_KEY];
    return Array.isArray(asked) ? asked.filter((id) => typeof id === 'string') : [];
}

// The event's settings with the mark and the host it asked for their role, whole: the server replaces the map. null when there is
// nothing to change; a wizard once finished stays finished.
export function markedSettings(event: MarkedEvent, marker: SetupMarker, askedMemberId: string | null): Record<string, unknown> | null {
    const settings = event.brandingSettings ?? {};
    const current = asMarker(settings[MARKER_KEY]);
    const next = current === 'done' ? current : marker;
    const asked = askedMembers(event);
    const isNew = askedMemberId !== null && !asked.includes(askedMemberId);
    if (current === next && !isNew) return null;
    return { ...settings, [MARKER_KEY]: next, ...(isNew && { [ASKED_KEY]: [...asked, askedMemberId] }) };
}

export function isNewSetupEvent({ createdAt }: Pick<EventDetailResponseDto, 'createdAt'>): boolean {
    return Date.parse(createdAt) >= Date.parse(EVERY_SECTION_SINCE);
}

// Opens by itself: a new event, of a type that has the wizard, whose hosts never closed or finished it.
export function opensByItself(event: MarkedEvent & Pick<EventDetailResponseDto, 'eventType' | 'createdAt'>): boolean {
    return setupConfig(event.eventType) !== null && isNewSetupEvent(event) && setupMarker(event) === null;
}

type RoleAskedEvent = MarkedEvent & Pick<EventDetailResponseDto, 'eventType' | 'createdAt' | 'modules'>;

// Whether the wizard is where this host is asked for their role, so the feed's role pop-up stays away (owner, 2026-12-26): it
// has asked them, or is about to. A host who comes after another one closed it never sees it, and gets the pop-up.
export function guideAsksRole(event: RoleAskedEvent, memberId: string | null): boolean {
    if (memberId !== null && askedMembers(event).includes(memberId)) return true;
    return isModuleAvailable(event.modules, 'save_my_date') && opensByItself(event);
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
