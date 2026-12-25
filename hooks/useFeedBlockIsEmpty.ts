'use client';

import { useCallback } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useEventVendors, useMyVendorRole } from '@/hooks/useVendors';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { isModuleAvailable } from '@/lib/eventLifecycle';
import { moduleOfBlock } from '@/lib/feedModuleBlocks';
import type { InvitationSection } from '@/lib/invitation/sections';
import { listedVendors } from '@/lib/vendors';
import { useIsHost } from '@/providers/EventProvider';

type Options = {
    sections: readonly InvitationSection[];
    // Off where nothing is left out (edit mode, an event without Save my date): it asks the server for nothing then.
    enabled: boolean;
    // The signed-out page draws a card for every module, and has no vendors or role to read.
    signedOut: boolean;
    // Drawn as a guest in a preview, whose event may be a sample: no role to read either.
    preview: boolean;
};

// Whether one of the feed's own blocks has nothing to show this viewer, so the page leaves it out: no band, and no turn in
// the theme's alternating backgrounds. Vendors: while none is listed, or the list is still on its way. RSVP: without its
// module, and for the event's vendors; while the role is still on its way it keeps its place, as nearly everyone gets it.
export function useFeedBlockIsEmpty(event: EventDetailResponseDto, { sections, enabled, signedOut, preview }: Options): (section: InvitationSection) => boolean {
    const { isAuthenticated } = useAuth();
    const isHost = useIsHost();
    const asMember = enabled && !signedOut;
    const hasVendors = asMember && isModuleAvailable(event.modules, 'vendors') && sections.some((section) => section.visible && moduleOfBlock(section) === 'vendors');
    const vendors = useEventVendors(hasVendors ? event.id : null);
    const role = useMyVendorRole(asMember && !preview && !isHost ? event.id : null);
    const noVendors = listedVendors(vendors.data ?? []).length === 0;
    const isVendor = Boolean(role.data);

    return useCallback(
        (section: InvitationSection) => {
            if (!enabled) return false;
            if (section.type === 'feedRsvp') return !isModuleAvailable(event.modules, 'rsvp') || isVendor;
            if (signedOut) return false;
            const key = moduleOfBlock(section);
            if (key === 'vendors') return noVendors;
            // Only members read these two (useFeedModuleBlockPart).
            return !isAuthenticated && (key === 'gallery' || key === 'wishbook');
        },
        [enabled, event.modules, isAuthenticated, isVendor, noVendors, signedOut],
    );
}
