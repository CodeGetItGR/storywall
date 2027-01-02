'use client';

import { type ReactNode, useState } from 'react';

import { FeedRsvpBlock } from '@/components/feed/layout/FeedRsvpBlock';
import { LazyInvitationRsvpPicture, LazyMemberInvitationRsvp } from '@/components/feed/rsvp/LazyInvitationRsvp';
import { useMyVendorRole } from '@/hooks/useVendors';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isRsvpClosed } from '@/lib/invitation/rsvpSessions';
import { invitationRsvpView, type RsvpViewer } from '@/lib/invitationRsvp';

type FeedRsvpPartInput = {
    event: EventDetailResponseDto;
    isHost: boolean;
    // Whether the viewer is a host isn't known yet.
    isRoleLoading: boolean;
    // The RSVP module is on.
    available: boolean;
    memberId: string | null;
    rsvpId: string | null;
    // The event has Save my date: RSVP is a section of the invitation, with the whole form. Without it, the strip.
    invitation: boolean;
    // This guest still has to reply (useRsvpPromptVisible): when the strip shows.
    prompts: boolean;
};

type FeedRsvpParts = {
    // For whoever is looking. null draws no section at all.
    rsvp: ReactNode | null;
    // For edit mode's preview: what a guest who hasn't replied sees.
    guestRsvp: ReactNode | null;
};

// What the feed's RSVP section draws.
export function useFeedRsvpPart({
    event,
    isHost,
    isRoleLoading,
    available,
    memberId,
    rsvpId,
    invitation,
    prompts,
}: FeedRsvpPartInput): FeedRsvpParts {
    // A host is never a vendor, so the host skips the role request.
    const vendor = useMyVendorRole(isHost ? null : event.id);
    // The time the page opened: the form doesn't vanish under the guest while they fill it in.
    const [openedAt] = useState(() => Date.now());
    const deadline = event.schedule.rsvpDeadline ?? null;

    if (!invitation) {
        const strip = <FeedRsvpBlock eventId={event.id} deadline={deadline} />;
        return { rsvp: prompts ? strip : null, guestRsvp: available ? strip : null };
    }

    const memberRole: RsvpViewer = vendor.data ? 'vendor' : 'guest';
    const role: RsvpViewer = isHost ? 'host' : memberRole;
    const closed = isRsvpClosed(deadline, openedAt);
    const view = invitationRsvpView({ available, role: isRoleLoading || vendor.isLoading ? null : role, replied: rsvpId !== null, closed });

    const parts: Record<typeof view, ReactNode | null> = {
        none: null,
        form: <LazyMemberInvitationRsvp event={event} memberId={memberId} rsvpId={rsvpId} closed={closed} />,
        answer: <LazyMemberInvitationRsvp event={event} memberId={memberId} rsvpId={rsvpId} closed={closed} />,
        closed: <LazyInvitationRsvpPicture event={event} closed />,
        locked: <LazyInvitationRsvpPicture event={event} note />,
    };
    return { rsvp: parts[view], guestRsvp: available ? <LazyInvitationRsvpPicture event={event} closed={closed} /> : null };
}
