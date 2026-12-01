'use client';

import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { eventHomeHref } from '@/lib/eventCapabilities';
import { routes } from '@/lib/routes';
import { initialsFromName } from '@/lib/utils';
import { useAuth } from '@/providers/AuthProvider';

import type { PhaseBarNav } from './PhaseActionBar';

// One of the tab bar's items that moves into the ☰ sheet, under the sections.
// icon null: Tools, drawn with the tab bar's wrench. href null: Tools opens its menu in the app.
export type PhaseSheetLink = { key: string; label: string; icon: string | null; href: string | null };

function noop() {}

// KAN-320 prototype, the phone bar in place of the tab bar: Home and the account in the bar, Playlist and Tools in ☰.
// Today's tab bar labels and icons.
export function usePhaseNav(event: EventDetailResponseDto) {
    const t = useTranslations('MobileTabBar');
    const moduleCopy = useModuleCopy(event.eventType);
    const { user } = useAuth();

    return useMemo(() => {
        const nav: PhaseBarNav = {
            homeHref: eventHomeHref(event),
            homeLabel: t('items.home'),
            accountLabel: t('openAccount'),
            initials: user ? initialsFromName(`${user.firstName} ${user.lastName}`) : '?',
            avatarUrl: user?.profilePictureUrl ?? null,
            // In the app it opens the account panel, as the tab bar's Menu does.
            onOpenAccount: noop,
        };
        const links: PhaseSheetLink[] = [
            { key: 'playlist', label: moduleCopy('playlist').name, icon: '/icons/music.svg', href: routes.events.tools.playlist(event.id) },
            { key: 'tools', label: t('toolsMenu'), icon: null, href: null },
        ];
        return { nav, links };
    }, [event, moduleCopy, t, user]);
}
