'use client';

import { useEffect, useState } from 'react';

import { MODE_SWITCH_TIP_SEEN_KEY } from '@/lib/feedMode';
import { browserStorage, hasSeenEditorTour, markEditorTourSeen } from '@/lib/invitation/editorTour';

// Whether the setup wizard's last screen explains the Invitation | Social Feed switch: only to someone the feed's own tip hasn't
// told yet, which then doesn't open (owner, 2026-12-26).
export function useInvitationSetupSwitchTip(onLastScreen: boolean): boolean {
    const [unseen] = useState(() => !hasSeenEditorTour(browserStorage(), MODE_SWITCH_TIP_SEEN_KEY));
    const shown = onLastScreen && unseen;

    useEffect(() => {
        if (shown) markEditorTourSeen(browserStorage(), MODE_SWITCH_TIP_SEEN_KEY);
    }, [shown]);

    return shown;
}
