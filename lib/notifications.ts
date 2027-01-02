import type { BillingNotificationType, NotificationCtaTarget, NotificationResponseDto, NotificationSeverity } from '@/lib/api/types';
import { EXTEND_COVERAGE_SECTION_ID } from '@/lib/billing';
import { routes } from '@/lib/routes';

// The inbox's query keys and page size. Here, not in the hook, so a server page can seed them.
export const notificationKeys = {
    all: ['notifications'] as const,
    detail: (id: string) => ['notifications', id] as const,
    unreadCount: ['notifications', 'unread-count'] as const,
};
export const NOTIFICATIONS_PAGE_SIZE = 30;

export const NOTIFICATION_FILTERS = ['all', 'billing', 'activity'] as const;
export type NotificationFilter = (typeof NOTIFICATION_FILTERS)[number];

// ctaTarget is a closed, growable set (notification-cta-target-fe-integration.md) — an
// unrecognized target hides the CTA rather than crashing or navigating nowhere.
// The plan targets open the billing tab directly: /settings/plan only redirects there, for older links.
const CTA_ROUTES: Record<NotificationCtaTarget, (params: Record<string, string>) => string> = {
    EVENT_PLAN_SETTINGS: (p) => routes.events.manage(p.eventId, { tab: 'billing' }),
    EVENT_GALLERY: (p) => routes.events.tools.gallery(p.eventId),
    EVENT_GUESTS: (p) => routes.events.invitationsQr(p.eventId),
    EVENT_COVERAGE_EXTEND: (p) => routes.events.manage(p.eventId, { tab: 'billing', section: EXTEND_COVERAGE_SECTION_ID }),
    EVENT_WISHBOOK: (p) => routes.events.tools.wishbook(p.eventId),
    EVENT_VENDORS: (p) => routes.events.manageVendors(p.eventId),
    EVENT_VENDOR_PAGE: (p) => routes.events.tools.vendorMe(p.eventId),
    EVENT_POST: (p) => routes.events.feed(p.eventId, { post: p.postId }),
};

export function notificationCtaRoute(notification: NotificationResponseDto): string | null {
    if (!notification.ctaTarget) return null;
    const build = CTA_ROUTES[notification.ctaTarget];
    return build ? build(notification.ctaParams ?? {}) : null;
}

const BILLING_TYPES: readonly string[] = [
    'WITHDRAWAL_REFUNDED',
    'WITHDRAWAL_HELD',
    'WITHDRAWAL_WITHHELD',
    'STORAGE_TRIM_SCHEDULED',
    'STORAGE_TRIM_WARNING',
] satisfies readonly BillingNotificationType[];

// A WITHDRAWAL_REFUNDED for one order leaves the event in place, so it must not
// read as "the event was deleted".
function isOrderScoped(notification: NotificationResponseDto): boolean {
    return notification.payload?.scope === 'ORDER';
}

// The message key under NotificationsPage.types that holds this notification's fallback copy.
export function notificationCopyType(notification: NotificationResponseDto): string {
    if (notification.type === 'WITHDRAWAL_REFUNDED' && isOrderScoped(notification)) return 'WITHDRAWAL_REFUNDED_ORDER';
    return notification.type;
}

export function isBillingNotification(notification: NotificationResponseDto): boolean {
    return notification.category === 'BILLING' || BILLING_TYPES.includes(notification.type);
}

export function filterNotifications(notifications: NotificationResponseDto[], filter: NotificationFilter): NotificationResponseDto[] {
    if (filter === 'billing') return notifications.filter(isBillingNotification);
    if (filter === 'activity') return notifications.filter((notification) => !isBillingNotification(notification));
    return notifications;
}

export function isBillingNotificationType(type: string): type is BillingNotificationType {
    return BILLING_TYPES.includes(type);
}

export function notificationSeverity(notification: NotificationResponseDto): NotificationSeverity {
    if (notification.severity) return notification.severity;
    // Both report the event disappearing/the host losing standing — give them the
    // same weight the old REFUND_APPROVED had. WITHDRAWAL_HELD changes nothing yet,
    // so it stays INFO via the fallback below.
    if (notification.type === 'WITHDRAWAL_REFUNDED' && isOrderScoped(notification)) return 'INFO';
    if (notification.type === 'WITHDRAWAL_REFUNDED' || notification.type === 'WITHDRAWAL_WITHHELD') return 'CRITICAL';
    if (notification.type === 'STORAGE_TRIM_WARNING') return 'CRITICAL';
    if (notification.type === 'STORAGE_TRIM_SCHEDULED') return 'WARNING';
    return 'INFO';
}

// Payload numbers/dates are precomputed server-side and rendered as-is so the
// in-app copy matches the email the host already received.
export function payloadString(notification: NotificationResponseDto, key: string): string | null {
    const value = notification.payload?.[key];
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    return null;
}

export function payloadNumber(notification: NotificationResponseDto, key: string): number | null {
    const value = notification.payload?.[key];
    return typeof value === 'number' ? value : null;
}

export function payloadBoolean(notification: NotificationResponseDto, key: string): boolean | null {
    const value = notification.payload?.[key];
    return typeof value === 'boolean' ? value : null;
}

// A count for plural copy: always a finite number, 0 when missing or not numeric.
export function payloadCount(notification: NotificationResponseDto, key: string): number {
    const value = notification.payload?.[key];
    const count = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
    return typeof count === 'number' && Number.isFinite(count) ? count : 0;
}
