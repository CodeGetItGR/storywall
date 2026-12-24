'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

import { CheckoutCelebration } from '@/components/checkout/CheckoutCelebration';
import { CheckoutConversionTags } from '@/components/checkout/CheckoutConversionTags';
import { AppLink } from '@/components/ui/AppLink';
import { useEventBilling, useOrderSync } from '@/hooks/useBilling';
import { useCheckoutCelebration } from '@/hooks/useCheckoutCelebration';
import { eventKeys } from '@/hooks/useEvent';
import { useFlowEvent } from '@/hooks/useFlowEvent';
import { useLeaveCheckoutOnBack } from '@/hooks/useLeaveCheckoutOnBack';
import { myEventsKeys } from '@/hooks/useMyEvents';
import { clearPendingCheckout, readPendingCheckout } from '@/lib/billing';
import { billingKeys } from '@/lib/billingKeys';
import { routes } from '@/lib/routes';
import { useActiveEvent } from '@/providers/EventProvider';

const REDIRECT_SECONDS = 5;

export default function CheckoutSuccessPage() {
    const { eventId } = useParams<{ eventId: string }>();
    const t = useTranslations('CheckoutSuccessPage');
    const router = useRouter();
    const queryClient = useQueryClient();
    const searchParams = useSearchParams();
    const activeEvent = useActiveEvent();
    const [pendingCheckout] = useState(() => readPendingCheckout(eventId));
    const orderId = searchParams.get('orderId') ?? pendingCheckout?.orderId ?? null;
    const targetPlanTierCode = searchParams.get('planTierCode') ?? pendingCheckout?.planTierCode ?? null;
    const billing = useEventBilling(eventId);
    const [timedOut, setTimedOut] = useState(false);
    const [secondsRemaining, setSecondsRemaining] = useState(REDIRECT_SECONDS);
    const isDraftEvent = activeEvent?.id === eventId && activeEvent.status === 'DRAFT';
    // A host who paid from the invitation editor goes back to it, to publish.
    const returnTo = pendingCheckout?.returnTo ?? null;
    const doneHref = returnTo ?? routes.events.feed(eventId);
    const paid = useMemo(
        () =>
            Boolean(orderId) &&
            billing.data?.orders.some((order) => order.id === orderId && order.status === 'PAID') &&
            (!targetPlanTierCode || billing.data.planTierCode === targetPlanTierCode),
        [billing.data, orderId, targetPlanTierCode],
    );
    const paidOrder = useMemo(
        () => (paid ? (billing.data?.orders.find((order) => order.id === orderId) ?? null) : null),
        [billing.data, orderId, paid],
    );
    // A draft's first payment gets the celebration instead of the countdown (wizard flag on), unless the
    // host paid from the invitation editor: they go back to it to publish.
    const celebration = useCheckoutCelebration(eventId, returnTo ? null : paidOrder);
    const exitHref = paid ? doneHref : routes.events.manage(eventId);
    useOrderSync(eventId, orderId, !paid && !timedOut);
    useLeaveCheckoutOnBack(exitHref);
    useFlowEvent(paid ? { name: 'Checkout Result', result: 'paid' } : timedOut ? { name: 'Checkout Result', result: 'timed_out' } : null);
    useEffect(() => {
        const timer = window.setTimeout(() => setTimedOut(true), 30000);
        return () => window.clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!paid) return;
        clearPendingCheckout(eventId);
        void queryClient.invalidateQueries({ queryKey: billingKeys.event(eventId) });
        // Prefix match: the plan decides which modules the event has, so the
        // detail, the module rows, every module's data and the QR links (the
        // gallery upload link is minted asynchronously after an upgrade) all
        // refetch on their next use.
        void queryClient.invalidateQueries({ queryKey: eventKeys.detail(eventId) });
        void queryClient.invalidateQueries({ queryKey: myEventsKeys.all });
    }, [eventId, paid, queryClient]);

    useEffect(() => {
        if (!paid || celebration.show) return;

        const redirectTimer = window.setTimeout(() => router.replace(doneHref), REDIRECT_SECONDS * 1000);
        const countdownTimer = window.setInterval(() => {
            setSecondsRemaining((current) => Math.max(current - 1, 0));
        }, 1000);

        return () => {
            window.clearTimeout(redirectTimer);
            window.clearInterval(countdownTimer);
        };
    }, [celebration.show, doneHref, paid, router]);

    if (celebration.show) {
        return (
            <main>
                {/* Celebration */}
                <CheckoutCelebration card={celebration.card} feedHref={celebration.feedHref} inviteHref={celebration.inviteHref} />
                {/* Ad conversion tags, only with the visitor's consent */}
                <CheckoutConversionTags purchase={paidOrder} />
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-xl px-4 py-10 text-center sm:py-16">
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-8">
                {/* Payment status */}
                <p className="text-xs font-semibold tracking-wide text-primary-dark uppercase">{t('eyebrow')}</p>
                <h1 className="mt-2 text-2xl font-bold text-ink">{paid ? t('paidTitle') : t('processingTitle')}</h1>
                <p className="mt-3 text-sm text-ink-muted">{paid ? t('paidBody') : timedOut ? t('timedOutBody') : t('processingBody')}</p>
                {orderId && <p className="mt-3 text-xs text-ink-faint">{t('orderId', { orderId })}</p>}
                {paid && (
                    <p className="mt-4 text-sm font-medium text-ink-muted">
                        {t(returnTo ? 'invitationCountdown' : 'redirectCountdown', { seconds: secondsRemaining })}
                    </p>
                )}
                {/* Actions */}
                <AppLink
                    className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white sm:w-auto"
                    href={exitHref}
                >
                    {paid ? t(returnTo ? 'backToInvitation' : 'backToEvent') : t('backToSetup')}
                </AppLink>
            </div>
            {!paid && isDraftEvent && <p className="mt-5 text-sm leading-relaxed text-ink-muted">{t('draftProcessingNote')}</p>}
            {/* Ad conversion tags, only with the visitor's consent */}
            <CheckoutConversionTags purchase={paidOrder} />
        </main>
    );
}
