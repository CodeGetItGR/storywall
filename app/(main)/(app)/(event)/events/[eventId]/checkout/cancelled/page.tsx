'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { clearPendingCheckout, readPendingCheckout } from '@/lib/billing';
import { draftInvitationReturnPath } from '@/lib/draftInvitation';
import { routes } from '@/lib/routes';

export default function CheckoutCancelledPage() {
    const { eventId } = useParams<{ eventId: string }>();
    const router = useRouter();

    useEffect(() => {
        // A host who left the invitation to pay goes back to it.
        const toInvitation = readPendingCheckout(eventId)?.returnTo === draftInvitationReturnPath(eventId);
        clearPendingCheckout(eventId);
        router.replace(toInvitation ? draftInvitationReturnPath(eventId) : routes.events.manage(eventId, { tab: 'overview', cancelled: true }));
    }, [eventId, router]);

    return null;
}
