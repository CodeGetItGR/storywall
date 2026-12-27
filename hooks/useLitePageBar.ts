'use client';

import { Check, Download, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import type { FeedSheetLink } from '@/hooks/useFeedSheetLinks';
import { useGuestCodeActions } from '@/hooks/useGuestCodeActions';
import { useLiteDownload } from '@/hooks/useLiteDownload';
import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import { usePlanUpgradeHref } from '@/hooks/usePlanUpgradeHref';
import { useEventQrLinks } from '@/hooks/useQrLinks';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { type LiteModulePage, liteModulePages } from '@/lib/eventCapabilities';
import { liteBarLayout, liteMenuSlot, liteModulePageOf } from '@/lib/liteBar';
import { findGuestQrLink } from '@/lib/qrLinks';
import { routes } from '@/lib/routes';
import { initialsFromName } from '@/lib/utils';
import { useAccountPanel } from '@/providers/AccountPanelProvider';
import { useAuth } from '@/providers/AuthProvider';

// The phone bar on a lite event's home: what goes in each slot, the ☰ lists and what each button does.
export function useLitePageBar(event: EventDetailResponseDto, items: MobileTabBarItems) {
    const t = useTranslations('LiteHome');
    const tBar = useTranslations('MobileTabBar');
    const moduleCopy = useModuleCopy(event.eventType);
    const { user } = useAuth();
    const { open: accountOpen, openAccount } = useAccountPanel();
    const { isHost } = items;
    const { data: qrLinks } = useEventQrLinks(isHost ? event.id : null);
    const guestLink = findGuestQrLink(qrLinks ?? []);
    const guestCode = useGuestCodeActions(guestLink, event.title);
    const upgradeHref = usePlanUpgradeHref(event.id);
    const download = useLiteDownload(event.id);
    const pages = liteModulePages(event.modules);
    const current = liteModulePageOf(items.pathname);
    const layout = liteBarLayout({
        pages,
        isHost,
        guestCodeActive: guestLink?.status === 'ACTIVE',
        canDownload: Boolean(download),
        canUpgrade: Boolean(upgradeHref),
    });
    const [sheetOpen, setSheetOpen] = useState(false);
    const openSheet = useCallback(() => setSheetOpen(true), []);
    const closeSheet = useCallback(() => setSheetOpen(false), []);
    const shareLabel = guestCode.copied ? t('shareCopied') : t('actions.share');

    const pageLink = useCallback(
        (page: LiteModulePage) => ({
            href: routes.events.tools[page](event.id),
            label: moduleCopy(page).name,
            icon: page === 'gallery' ? '/icons/camera.svg' : '/icons/wishbook.svg',
            active: page === current,
        }),
        [current, event.id, moduleCopy],
    );

    const actions = useMemo(() => {
        const links: FeedSheetLink[] = [];
        for (const action of layout.sheetActions) {
            if (action === 'download' && download) links.push({ key: 'download', label: t('actions.download'), icon: Download, onSelect: download });
            if (action === 'share') {
                links.push({ key: 'share', label: shareLabel, icon: guestCode.copied ? Check : Share2, onSelect: guestCode.share });
            }
        }
        return links;
    }, [download, guestCode.copied, guestCode.share, layout.sheetActions, shareLabel, t]);

    // The Event menu, without the lite pages (the bar reaches them) or the dashboard (the green Overview button does).
    const { context } = items;
    const tools = useMemo(
        (): FeedSheetLink[] =>
            context.items
                .filter((item) => item.key !== 'manage' && liteModulePageOf(item.href.split('?')[0]) === null)
                .map((item) => ({ key: item.key, label: item.label, icon: item.icon, onSelect: () => context.open(item.href) })),
        [context],
    );

    const menu = useMemo(() => liteMenuSlot([...actions, ...tools]), [actions, tools]);

    return {
        layout,
        pageLink,
        menu,
        qrSettingsHref: routes.events.invitationsQr(event.id),
        upgradeHref,
        home: items.home,
        guestLink,
        guestCode,
        labels: {
            bar: tBar('eventNavigation'),
            upgrade: t('actions.upgrade'),
            home: tBar('items.home'),
            menu: tBar('menu'),
            sheetTitle: t('tabsLabel'),
            account: tBar('openAccount'),
            qr: t('actions.qr'),
            share: shareLabel,
        },
        account: {
            open: accountOpen,
            openAccount,
            initials: user ? initialsFromName(`${user.firstName} ${user.lastName}`) : '?',
            avatarUrl: user?.profilePictureUrl ?? null,
        },
        sheet: { open: sheetOpen, openSheet, closeSheet, actions, tools, toolsLabel: context.label },
    };
}
