'use client';

import { useTranslations } from 'next-intl';
import { type MouseEvent, useCallback, useState } from 'react';

import { useFeedSheetLinks } from '@/hooks/useFeedSheetLinks';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import type { FeedBar } from '@/lib/feedBar';
import { feedBarSlots } from '@/lib/feedBarSlots';
import type { InvitationSection } from '@/lib/invitation/sections';
import { initialsFromName } from '@/lib/utils';
import { useAccountPanel } from '@/providers/AccountPanelProvider';
import { useAuth } from '@/providers/AuthProvider';

// The feed's phone bar (KAN-320): its labels, the ☰ sheet and what each button does.
export function useFeedPhaseBar(bar: FeedBar, items: MobileTabBarItems, canCompose: boolean) {
    const t = useTranslations('MobileTabBar');
    const tEditor = useTranslations('FeedEditor');
    const tLayout = useTranslations('FeedLayout');
    const tLite = useTranslations('LiteHome');
    const steps = useTranslations('FeedBar.steps');
    const { user } = useAuth();
    const { open: accountOpen, openAccount } = useAccountPanel();
    const sheetLinks = useFeedSheetLinks(items, bar.showsPlaylist);
    const [sheetOpen, setSheetOpen] = useState(false);
    const openSheet = useCallback(() => setSheetOpen(true), []);
    const closeSheet = useCallback(() => setSheetOpen(false), []);
    const { onSelectSection } = bar;
    const selectSection = useCallback(
        (section: InvitationSection) => {
            setSheetOpen(false);
            onSelectSection(section);
        },
        [onSelectSection],
    );
    // Home on the feed itself goes back to the top; elsewhere it opens the feed.
    const onFeed = items.isFeedPage;
    const goHome = useCallback(
        (event: MouseEvent<HTMLAnchorElement>) => {
            if (!onFeed) return;
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        },
        [onFeed],
    );

    return {
        labels: {
            home: t('items.home'),
            menu: t('menu'),
            // Social Feed's ☰ lists no sections (owner, 2026-12-27).
            sheetTitle: bar.sections.length > 0 ? tLite('tabsLabel') : t('menu'),
            compose: t('compose'),
            account: t('openAccount'),
            bar: t('eventNavigation'),
            edit: tEditor('edit'),
            socialFeed: tLayout('socialFeed'),
        },
        slots: feedBarSlots({ hasStep: Boolean(bar.main), middle: bar.middle, canCompose }),
        mainLabel: bar.main ? steps(bar.main.step) : null,
        account: {
            open: accountOpen,
            openAccount,
            initials: user ? initialsFromName(`${user.firstName} ${user.lastName}`) : '?',
            avatarUrl: user?.profilePictureUrl ?? null,
        },
        sheet: { open: sheetOpen, openSheet, closeSheet, selectSection, ...sheetLinks },
        goHome,
    };
}
