'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { CreateEventFlowMode } from '@/hooks/useCreateEventStepNavigation';
import { useResetOnBfcacheRestore } from '@/hooks/useResetOnBfcacheRestore';
import { clearPendingCheckout } from '@/lib/billing';
import {
    CREATE_EVENT_CODE_PARAM,
    CREATE_EVENT_OPTION_PARAM,
    CREATE_EVENT_PLAN_PARAM,
    CREATE_EVENT_PRODUCT_PARAM,
    CREATE_EVENT_RUN_PARAM,
    CREATE_EVENT_TYPE_PARAM,
    newCreateEventRunId,
    readCreateEventCheckout,
    rememberCreateEventCheckout,
} from '@/lib/createEventSteps';
import { clearCreateEventWizardDraft, readCreateEventWizardDraft } from '@/lib/createEventWizardDraft';
import { replaceWizardEntry } from '@/lib/createEventWizardHistory';
import { withWizardParams } from '@/lib/createEventWizardUrl';
import { replacePageUrl } from '@/lib/overlayHistory';
import { routes } from '@/lib/routes';
import { parseSiteProduct } from '@/lib/site/products';
import { useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

// How long a step back past a wizard entry may take before the host is sent to
// the draft instead (there may be nothing to go back to).
const STEP_BACK_FALLBACK_MS = 1000;

/**
 * The wizard creates the draft before it opens checkout. Back from checkout
 * reloads the wizard with its fields gone, so a run that went to checkout
 * sends the host to its draft instead: the first wizard entry reached opens
 * the draft's page, and the run's earlier entries step back past themselves.
 * The form stays hidden until the run is known to have no checkout.
 */
export function useCreateEventRun(mode: CreateEventFlowMode = 'legacy'): { isReady: boolean } {
    const router = useRouter();
    const searchParams = useSearchParams();
    const run = searchParams.get(CREATE_EVENT_RUN_PARAM);
    const step = searchParams.get('step');
    // Kept so the form, which mounts once the run is known, opens on the linked type, product, plan, duration and code.
    const type = searchParams.get(CREATE_EVENT_TYPE_PARAM);
    const product = parseSiteProduct(searchParams.get(CREATE_EVENT_PRODUCT_PARAM));
    const plan = searchParams.get(CREATE_EVENT_PLAN_PARAM);
    const option = searchParams.get(CREATE_EVENT_OPTION_PARAM);
    const code = searchParams.get(CREATE_EVENT_CODE_PARAM);
    // A design being published has answers of its own, and is always what Back from checkout opens.
    const trialId = useCreateEventTrialContext()?.id ?? null;
    // The run found to have no checkout. Storage is read after mount, so the
    // server render and hydration show the loading state.
    const [checkedRun, setCheckedRun] = useState<string | null>(null);

    // The run this page is already leaving for its draft: the effect running again must not step back out of the page.
    const leavingRun = useRef<string | null>(null);

    // A page restored from the back/forward cache still shows the form: check again.
    useResetOnBfcacheRestore(useCallback(() => setCheckedRun(null), []));

    useEffect(() => {
        if (!run) {
            // Deferred a task: on a full page load this effect runs before the Next router's own
            // (a parent's) has wrapped history.replaceState, and an unwrapped write never reaches
            // useSearchParams, which would leave the run, and the form, waiting forever.
            const write = window.setTimeout(() => {
                if (mode === 'wizard') {
                    // The wizard lives on whatever page it opened over; a saved run carries on.
                    const nextRun = readCreateEventWizardDraft(trialId)?.run ?? newCreateEventRunId();
                    replaceWizardEntry(withWizardParams(new URL(window.location.href), { run: nextRun }));
                    return;
                }
                replacePageUrl(routes.events.new({ step, run: newCreateEventRunId(), type, product, plan, option, code }));
            });
            return () => window.clearTimeout(write);
        }
        if (checkedRun === run || leavingRun.current === run) return;

        const checkout = readCreateEventCheckout(run);
        if (!checkout) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is client-only, so it is read once after mount.
            setCheckedRun(run);
            return;
        }

        const draftPage = checkout.designed
            ? routes.events.feed(checkout.eventId, trialId ? { view: 'invitation' } : {})
            : routes.events.manage(checkout.eventId, { tab: 'overview', cancelled: true });
        if (!checkout.returned) {
            leavingRun.current = run;
            rememberCreateEventCheckout(run, checkout.eventId, { returned: true, designed: checkout.designed });
            clearPendingCheckout(checkout.eventId);
            // Reloaded before the answers were cleared: the next wizard would take this run up again.
            if (checkout.designed && readCreateEventWizardDraft(trialId)?.run === run) clearCreateEventWizardDraft(trialId);
            router.replace(draftPage);
            return;
        }

        window.history.back();
        const fallback = window.setTimeout(() => router.replace(draftPage), STEP_BACK_FALLBACK_MS);
        return () => window.clearTimeout(fallback);
    }, [checkedRun, code, mode, option, plan, product, router, run, step, trialId, type]);

    return { isReady: Boolean(run) && checkedRun === run };
}
