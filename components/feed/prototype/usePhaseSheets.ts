'use client';

import { useCallback, useState } from 'react';

import type { PhaseAction } from './usePhaseActions';

// KAN-320 prototype: the ☰ sheet and the join step a signed-out guest gets. Picking a section closes the sheet; in
// the app it would open that section in the Invitation view.
export function usePhaseSheets() {
    const [sectionsOpen, setSectionsOpen] = useState(false);
    const [joinAction, setJoinAction] = useState<PhaseAction | null>(null);

    const openSections = useCallback(() => setSectionsOpen(true), []);
    const openJoin = useCallback((action: PhaseAction) => setJoinAction(action), []);
    const close = useCallback(() => {
        setSectionsOpen(false);
        setJoinAction(null);
    }, []);

    return { sectionsOpen, joinAction, openSections, openJoin, close, selectSection: close };
}
