'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { readCreateEventWizardDraft, writeCreateEventWizardDraft } from '@/lib/createEventWizardDraft';
import { closeWizard, pushWizardEntry } from '@/lib/createEventWizardHistory';
import { CREATE_EVENT_STEP_PARAM, CREATE_WIZARD_PARAM, isWizardOpen, withWizardParams } from '@/lib/createEventWizardUrl';
import { trialIdOfPath } from '@/lib/tryDesignAddress';

// The create wizard over a design's own address, as ?create=1 has it over any page.
export function useTrialWizard(id: string | null) {
    const pathname = usePathname();
    const search = useSearchParams();
    const isOpen = id !== null && trialIdOfPath(pathname) === id && isWizardOpen(search);
    return { isOpen, close: closeWizard };
}

// Publish: the wizard opens on its plan step, on the plan that fits the design as it is now.
export function useOpenTrialWizard(id: string | null): () => void {
    const pathId = trialIdOfPath(usePathname());
    const { isRefreshingSession } = useAuth();
    const [isAsked, setIsAsked] = useState(false);

    useEffect(() => {
        // A design saved for the first time by Publish takes its address first.
        if (!isAsked || !id || pathId !== id || isRefreshingSession) return;
        const draft = readCreateEventWizardDraft(id);
        if (draft) writeCreateEventWizardDraft({ ...draft, planCode: '' }, id);
        pushWizardEntry(withWizardParams(new URL(window.location.href), { [CREATE_WIZARD_PARAM]: '1', [CREATE_EVENT_STEP_PARAM]: 'plan' }));
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is the browser's, so it is changed after a render has it.
        setIsAsked(false);
    }, [id, isAsked, isRefreshingSession, pathId]);

    return useCallback(() => setIsAsked(true), []);
}
