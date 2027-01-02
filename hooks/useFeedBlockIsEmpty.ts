'use client';

import { useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { type TypedGiftAccount, useInvitationGift } from '@/hooks/useInvitationGift';
import { useMyVendorRole } from '@/hooks/useVendors';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationSection } from '@/lib/invitation/sections';
import { isTrialEvent } from '@/lib/invitationTrial/trialEvent';
import { useContentAccessMode, useIsHost } from '@/providers/EventProvider';

type Options = {
    // Off where nothing is left out (edit mode, an event without Save my date): it asks the server for nothing then.
    enabled: boolean;
    // The signed-out page draws a card for every module, and has no role to read.
    signedOut: boolean;
    // Drawn as a guest in a preview, whose event may be a sample: no role to read either.
    preview: boolean;
    // The gift account as typed in the setup guide, in place of the saved one.
    typedGift?: TypedGiftAccount;
};

// Whether one of the feed's own blocks has nothing to show this viewer, so the page leaves it out: no band, and no turn in
// the theme's alternating backgrounds. RSVP: without its module, and for the event's vendors; while the role is still on
// its way it keeps its place, as nearly everyone gets it. Gifts: for guests, until the event has a gift account; it keeps
// its place while that loads too, drawing no band (feed-block-hides-empty). Boy or Girl? and Quiz &
// Polls: in the public demo, which has no page for them.
export function useFeedBlockIsEmpty(event: EventDetailResponseDto, { enabled, signedOut, preview, typedGift }: Options): (section: InvitationSection) => boolean {
    const { isAuthenticated } = useAuth();
    const isHost = useIsHost();
    const isDemoVisitor = useContentAccessMode() === 'demoVisitor';
    const role = useMyVendorRole(enabled && !signedOut && !preview && !isHost ? event.id : null);
    const isVendor = Boolean(role.data);
    const gift = useInvitationGift(enabled && !signedOut ? event.id : null, typedGift);
    const lacksGift = (!isHost || preview) && !gift.loading && !gift.account?.iban.trim();

    return useCallback(
        (section: InvitationSection) => {
            if (!enabled) return false;
            if (section.type === 'feedRsvp') return !isModuleAvailable(event.modules, 'rsvp') || isVendor;
            if (signedOut) return false;
            const key = moduleOfBlock(section);
            if (key === 'wishlist') return lacksGift;
            if (isDemoVisitor && (key === 'he_or_she' || key === 'quiz_polls')) return true;
            // Only members read these two (useFeedModuleBlockPart); a design with no event yet draws them empty.
            return !isAuthenticated && !isTrialEvent(event.id) && (key === 'gallery' || key === 'wishbook');
        },
        [enabled, event.id, event.modules, isAuthenticated, isDemoVisitor, isVendor, lacksGift, signedOut],
    );
}
