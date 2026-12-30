import type { EventDetailResponseDto, EventModuleResponseDto, ModuleKey } from '@/lib/api/types';
import { isEventDeleted } from '@/lib/eventLifecycle';
import { routes } from '@/lib/routes';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

type SetupModule = Pick<EventModuleResponseDto, 'moduleKey' | 'isAvailable' | 'isAvailableForSetup'>;
type DraftEvent = Pick<EventDetailResponseDto, 'status' | 'deletedAt'> & { suspended?: boolean; modules?: SetupModule[] };

// Whether the host can set a module up now, before paying too. Only the host's own invitation screens ask this: every
// other screen keeps isAvailable, which stays false until the event is paid. An older server doesn't send the field.
export function canSetUpModule(modules: SetupModule[] | null | undefined, moduleKey: ModuleKey): boolean {
    return modules?.some((module) => module.moduleKey === moduleKey && (module.isAvailableForSetup ?? module.isAvailable)) ?? false;
}

// An unpaid event whose host can design the invitation.
export function isDraftWithInvitation(event: DraftEvent | null | undefined): boolean {
    if (!event || event.status !== 'DRAFT' || event.suspended || isEventDeleted(event)) return false;
    return canSetUpModule(event.modules, SAVE_MY_DATE_MODULE_KEY);
}

// The modules the invitation draws or its setup guide fills in. Posts, stories, the playlist, vendors and co-hosts stay
// closed until the event is paid.
const INVITATION_MODULES: ReadonlySet<ModuleKey> = new Set<ModuleKey>([
    SAVE_MY_DATE_MODULE_KEY,
    'rsvp',
    'schedule',
    'wishlist',
    'wishbook',
    'gallery',
    'he_or_she',
    'quiz_polls',
    'theme',
    'member_roles',
]);

// The event as the invitation's own page reads it: on an unpaid event, what the invitation is made of counts as available.
// For the host's invitation page only; the cached event keeps its own answers.
export function draftSetupEvent<T extends DraftEvent>(event: T): T {
    if (!isDraftWithInvitation(event)) return event;
    return {
        ...event,
        modules: event.modules?.map((module) =>
            INVITATION_MODULES.has(module.moduleKey) ? { ...module, isAvailable: canSetUpModule([module], module.moduleKey) } : module,
        ),
    };
}

// The pages an unpaid event's host can open besides manage, add-ons and checkout: the invitation, its places, its schedule
// and its gift account.
export function isDraftInvitationRouteAllowed(pathname: string, event: DraftEvent & { id: string }): boolean {
    if (!isDraftWithInvitation(event)) return false;
    const { id, modules } = event;
    const allowed = [
        routes.events.feed(id),
        routes.events.location(id),
        routes.events.location(id, 'main'),
        routes.events.location(id, 'secondary'),
        routes.events.tools.schedule(id),
    ];
    if (canSetUpModule(modules, 'wishlist')) allowed.push(routes.events.tools.gifts(id));
    return allowed.includes(pathname);
}

// The invitation's own page, whose bar says the event isn't published.
export function isDraftInvitationPage(pathname: string, event: DraftEvent & { id: string }): boolean {
    return isDraftWithInvitation(event) && pathname === routes.events.feed(event.id);
}

// Where paying for an unpaid invitation, and closing the payment page, bring its host back to.
export function draftInvitationReturnPath(eventId: string): string {
    return routes.events.feed(eventId, { view: 'invitation' });
}
