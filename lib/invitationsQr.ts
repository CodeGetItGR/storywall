import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { SAVE_MY_DATE_MODULE_KEY } from '@/lib/saveMyDateRelease';

// The rows of "What guests see" on Invitations & QR codes (KAN-225): what scanning the event's
// code offers a guest, in the scan page's order (see qrLandingRows).
export type GuestChoiceRow = 'join' | 'invitation' | 'upload' | 'wish';

// Whether the event's code offers its invitation: the event has it, and its paid time still runs. The same
// test as offersInvitation on the scanned code (see qrLandingPlan).
export function guestsSeeInvitation(event: Pick<EventDetailResponseDto, 'modules' | 'schedule'>, now: number = Date.now()): boolean {
    const coverageEndsAt = event.schedule.coverageEndsAt;
    return isModuleAvailable(event.modules, SAVE_MY_DATE_MODULE_KEY) && coverageEndsAt !== null && Date.parse(coverageEndsAt) > now;
}

export function guestChoiceRows({
    takesGuests,
    showInvitation,
    uploads,
    wishes,
}: {
    // Whether the code lets a guest join: not on a plan without the feed.
    takesGuests: boolean;
    showInvitation: boolean;
    uploads: boolean;
    wishes: boolean;
}): GuestChoiceRow[] {
    const rows: GuestChoiceRow[] = [];
    if (showInvitation) rows.push('invitation');
    if (uploads) rows.push('upload');
    if (wishes) rows.push('wish');
    if (takesGuests) rows.push('join');
    return rows;
}
