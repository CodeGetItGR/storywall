import { fetchEventBilling } from '@/hooks/useBilling';
import { fetchEventDetail } from '@/hooks/useEvent';
import type { PublishedTrial } from '@/providers/createEvent/CreateEventTrialContext';

// The event an invitation became, asked anew each time: what is paid for is compared with it.
export async function loadPublishedTrial(eventId: string): Promise<PublishedTrial> {
    const [event, billing] = await Promise.all([fetchEventDetail(eventId), fetchEventBilling(eventId)]);
    return { event, billing };
}

export const isUnpaid = ({ billing }: PublishedTrial): boolean => billing.eventStatus === 'DRAFT';
