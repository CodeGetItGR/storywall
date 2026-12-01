'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { routes } from '@/lib/routes';

import { type FeedPhase, NEEDS_ACCOUNT, PHASE_ACTIONS, type PhaseActionKey } from './phaseActions';

// One of the bar's actions: its label (also the icon's alt), its small gradient icon from public/icons (none for Add
// to calendar, drawn with a line icon), and where it goes. gated: a signed-out guest gets the join step instead.
export type PhaseAction = { key: PhaseActionKey; label: string; icon: string | null; href: string | null; gated: boolean };

const ICONS: Record<PhaseActionKey, string | null> = {
    rsvp: '/icons/modules/rsvp.svg',
    calendar: null,
    photo: '/icons/camera.svg',
    wish: '/icons/wishbook.svg',
};

// The bar's main and icon actions for the phase, with today's labels (all placeholders for the owner's review).
export function usePhaseActions(eventId: string, phase: FeedPhase, signedOut: boolean) {
    const t = useTranslations();

    return useMemo(() => {
        const labels: Record<PhaseActionKey, string> = {
            rsvp: t('MobileTabBar.items.rsvp'),
            calendar: t('FeedPage.addToCalendar'),
            photo: t('FeedEditor.addPhoto'),
            wish: t('QrCodePage.guestCode.wishButton'),
        };
        const hrefs: Record<PhaseActionKey, string | null> = {
            rsvp: routes.events.tools.rsvp(eventId),
            calendar: null,
            photo: routes.events.tools.gallery(eventId),
            wish: routes.events.tools.wishbook(eventId),
        };
        const action = (key: PhaseActionKey): PhaseAction => ({
            key,
            label: labels[key],
            icon: ICONS[key],
            href: hrefs[key],
            gated: signedOut && NEEDS_ACCOUNT.has(key),
        });
        const { main, second } = PHASE_ACTIONS[phase];
        return { main: action(main), second: action(second), menuLabel: t('MobileTabBar.menu'), sectionsLabel: t('LiteHome.tabsLabel') };
    }, [eventId, phase, signedOut, t]);
}
