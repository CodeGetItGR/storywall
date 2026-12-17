import type { EventDetailResponseDto, OrderKind } from '@/lib/api/types';
import { eventCapabilities } from '@/lib/eventCapabilities';
import { routes } from '@/lib/routes';

// The celebration replaces the success page only for a draft's first payment (its activation
// order); the event itself is already ACTIVE by then, so its status can't tell.
export function showsCheckoutCelebration(wizardEnabled: boolean, paidOrder: { kind: OrderKind } | null): boolean {
    return wizardEnabled && paidOrder?.kind === 'ACTIVATION';
}

// Where a celebration's Invite guests button goes: none while the event loads, and none for an event that takes no
// guests (a lite plan), so the button never shows there.
export function celebrationInviteHref(event: Pick<EventDetailResponseDto, 'id' | 'capabilities' | 'suspended'> | null | undefined): string | null {
    if (!event || eventCapabilities(event)?.takesGuests !== true) return null;
    return routes.events.invitationsQr(event.id);
}
