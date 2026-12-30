'use client';

import { useLocale } from 'next-intl';
import { useMemo } from 'react';

import type { useQrLanding } from '@/hooks/useQrLanding';
import { useQrLandingForm } from '@/hooks/useQrLandingForm';
import { useEventQrLinks } from '@/hooks/useQrLinks';
import type { Locale } from '@/i18n/config';
import { getPublicLandingPath } from '@/i18n/publicLocale';
import { demoQrNoticeKey, demoQrResolution } from '@/lib/demo/demoQrLanding';
import { type DemoGuestPage, demoGuestPagePathForEvent } from '@/lib/demo/demoRouting';
import { qrLandingPlan, qrLandingStart, resolveQrLandingToken } from '@/lib/qrLanding';
import { routes } from '@/lib/routes';
import { useActiveEvent } from '@/providers/EventProvider';
import { useFeedEditorEnabled } from '@/providers/FeedEditorFlagProvider';

type QrLandingView = 'chooser' | 'upload' | 'wish';

// The demo's stand-in for useQrLanding: the same page a scanned code opens, seen as a guest without an
// account. The demo visitor is the host, so the plan is built for a guest rather than from their membership.
export function useDemoQrLanding(page: DemoGuestPage) {
    const event = useActiveEvent();
    const locale = useLocale() as Locale;
    // On only for a demo event with a designed invitation (DemoShell).
    const hasInvitation = useFeedEditorEnabled();
    const invitationFeedPath = event && hasInvitation ? demoGuestPagePathForEvent(event.id, 'invitation') : null;
    const { data: qrLinks, isLoading } = useEventQrLinks(event?.id ?? null);

    const scanned = useMemo(
        () => (event && qrLinks ? demoQrResolution(event, qrLinks, page, { hasInvitation }) : null),
        [event, qrLinks, page, hasInvitation],
    );
    const resolution = scanned?.resolution;
    const plan = useMemo(
        () => qrLandingPlan(resolution, { isMember: false, hasWishbook: false, invitationFeedPath }),
        [resolution, invitationFeedPath],
    );
    const start = qrLandingStart(plan);
    const startView: QrLandingView | null = start === 'upload' || start === 'wish' || start === 'chooser' ? start : null;

    const { chosen, choose, closeForm: back, isSent, setIsSent } = useQrLandingForm(startView);
    const view = chosen ?? startView;

    const scannedToken = scanned?.token ?? '';
    const landing: ReturnType<typeof useQrLanding> = {
        resolution,
        error: null,
        isLoading,
        plan,
        eventId: event?.id ?? null,
        isSignedIn: false,
        view,
        choose,
        back,
        isSent,
        setIsSent,
        canGoBack: startView === 'chooser' && view !== 'chooser',
        uploadToken: resolveQrLandingToken(plan.uploadToken, scannedToken),
        wishToken: resolveQrLandingToken(plan.wishToken, scannedToken),
        member: null,
    };

    return {
        landing,
        // No working code to scan, or nothing it offers.
        isUnavailable: !isLoading && plan.choices.length === 0,
        noticeKey: isSent ? null : demoQrNoticeKey(view),
        plansHref: `${getPublicLandingPath(locale)}#pricing`,
        demoHref: event ? routes.events.feed(event.id) : null,
    };
}
