import { endpoints } from '@/lib/api/endpoints';
import type { InvitationVisitRequestDto } from '@/lib/api/types';
import { getAccessToken } from '@/lib/auth/tokenStore';

export const invitationVisitKeys = {
    total: (eventId: string) => ['events', eventId, 'invitation-visits'] as const,
};

// A guest saw an event's invitation. Spring counts a visitor once a day and never a host, whom it knows by the Bearer
// token. Best effort, outside the API client: a failure is nobody's business on the page.
export function sendInvitationVisit(body: InvitationVisitRequestDto) {
    const accessToken = getAccessToken();
    fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? ''}${endpoints.invitationVisits.record}`, {
        method: 'POST',
        keepalive: true,
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json', ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}) },
        body: JSON.stringify(body),
    }).catch(() => undefined);
}
