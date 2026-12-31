'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/hooks/useAuth';
import { useCreateEventWizardAccountView } from '@/hooks/useCreateEventWizardAccountView';
import { useFlowEvent } from '@/hooks/useFlowEvent';
import { localeCookieChanged } from '@/hooks/useNavigateAfterSignIn';
import { accountDestination } from '@/lib/createEventWizardAccount';
import { readCreateEventWizardDraft } from '@/lib/createEventWizardDraft';
import { withWizardParams } from '@/lib/createEventWizardUrl';
import { routes } from '@/lib/routes';
import { useCreateEventForm } from '@/providers/createEvent/CreateEventFormContext';
import { useCreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

// The account step's "what next": once someone is signed in, review for a verified account, the code
// for an unverified one, the console for an admin. A sign-in that restored another language reloads
// the page (the draft brings the host back here).
export function useCreateEventWizardAccount() {
    const router = useRouter();
    const { user, isBootstrapping, isRefreshingSession } = useAuth();
    const { step, goToStep, selectedPlan, selectedOption, checkoutCode } = useCreateEventForm();
    const accountView = useCreateEventWizardAccountView();
    // Not until the page has re-rendered for the new session (see isRefreshingSession).
    const destination =
        isBootstrapping || isRefreshingSession ? null : accountDestination(user ? { emailVerified: user.emailVerified, role: user.role } : null);
    const { view, show } = accountView;

    // A design being published moves to the account first; review waits for it.
    const trial = useCreateEventTrialContext();
    const [claimFailed, setClaimFailed] = useState(false);
    const waitsForClaim = trial !== null && !trial.owned && destination === 'review';
    const claim = trial?.claim;
    useEffect(() => {
        if (step !== 'account' || !waitsForClaim || claimFailed || !claim) return;
        void claim().then((done) => setClaimFailed(!done));
    }, [claim, claimFailed, step, waitsForClaim]);
    const retryClaim = useCallback(() => setClaimFailed(false), []);

    // The wizard's sign-in and sign-up screens count as the login and register pages of the create funnel.
    const authPage = step !== 'account' ? null : view === 'signin' ? 'login' : view === 'signup' ? 'register' : null;
    useFlowEvent(authPage ? { name: 'Auth Page', page: authPage, from: 'create' } : null);

    useEffect(() => {
        if (step !== 'account' || !destination) return;
        if (destination === 'admin') router.replace(routes.admin);
        else if (destination === 'review') {
            if (!waitsForClaim) goToStep('overview');
        } else if (view !== 'code' && view !== 'email') show('code');
    }, [destination, goToStep, router, show, step, view, waitsForClaim]);

    // Passed to the forms: after a sign-in, only the language needs handling here.
    // The design is saved and on the account before the page goes.
    const flush = trial?.flush;
    const trialId = trial?.id;
    const planCode = selectedPlan?.code;
    const optionId = selectedOption?.id;
    const onSignedIn = useCallback(async () => {
        if (flush && claim) {
            const saved = await flush();
            if (!(await claim()) || !saved) return;
        }
        if (!localeCookieChanged()) return;
        // A browser that stores nothing has only the address to keep the design's plan in.
        if (trialId && !readCreateEventWizardDraft(trialId)) {
            const picked = { plan: planCode, option: optionId, code: checkoutCode };
            window.location.replace(withWizardParams(new URL(window.location.href), picked));
        } else window.location.reload();
    }, [checkoutCode, claim, flush, optionId, planCode, trialId]);

    // Signed in while a sign-up or sign-in screen still shows: the step is about to move on, so its
    // button stays busy and can't send the form twice.
    const isFinishingSignIn = user !== null;

    return { ...accountView, onSignedIn, isFinishingSignIn, claiming: waitsForClaim ? { failed: claimFailed, retry: retryClaim } : null };
}
