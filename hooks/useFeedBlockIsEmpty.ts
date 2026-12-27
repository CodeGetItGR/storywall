'use client';

import { useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useMyVendorRole } from '@/hooks/useVendors';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationSection } from '@/lib/invitation/sections';
import { useIsHost } from '@/providers/EventProvider';

type Options = {
    // Off where nothing is left out (edit mode, an event without Save my date): it asks the server for nothing then.
    enabled: boolean;
    // The signed-out page draws a card for every module, and has no role to read.
    signedOut: boolean;
    // Drawn as a guest in a preview, whose event may be a sample: no role to read either.
    preview: boolean;
};

// Whether one of the feed's own blocks has nothing to show this viewer, so the page leaves it out: no band, and no turn in
// the theme's alternating backgrounds. RSVP: without its module, and for the event's vendors; while the role is still on
// its way it keeps its place, as nearly everyone gets it.
export function useFeedBlockIsEmpty(event: EventDetailResponseDto, { enabled, signedOut, preview }: Options): (section: InvitationSection) => boolean {
    const { isAuthenticated } = useAuth();
    const isHost = useIsHost();
    const role = useMyVendorRole(enabled && !signedOut && !preview && !isHost ? event.id : null);
    const isVendor = Boolean(role.data);

    return useCallback(
        (section: InvitationSection) => {
            if (!enabled) return false;
            if (section.type === 'feedRsvp') return !isModuleAvailable(event.modules, 'rsvp') || isVendor;
            if (signedOut) return false;
            const key = moduleOfBlock(section);
            // Only members read these two (useFeedModuleBlockPart).
            return !isAuthenticated && (key === 'gallery' || key === 'wishbook');
        },
        [enabled, event.modules, isAuthenticated, isVendor, signedOut],
    );
}
