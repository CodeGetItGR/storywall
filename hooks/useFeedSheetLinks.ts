'use client';

import { Check, type LucideIcon, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import type { MobileTabBarItems } from '@/hooks/useMobileTabBarItems';
import { VENDOR_TYPE_ICONS } from '@/lib/vendorTypeIcons';

// One of the tab bar's items in the feed's ☰ sheet (KAN-320). icon: a small picture from public/icons, or a line icon.
export type FeedSheetLink = { key: string; label: string; icon: string | LucideIcon } & ({ href: string } | { onSelect: () => void });

// The tab bar's items the feed's bar has no room for, in today's order and with today's labels and icons: Playlist,
// the vendor page, RSVP and Share invite, then the Event menu or Tools as their own group.
export function useFeedSheetLinks(items: MobileTabBarItems, showsPlaylist = true) {
    const t = useTranslations('MobileTabBar');
    const vendors = useTranslations('Vendors');
    const { playlist, vendor, rsvp, inviteShare, context } = items;

    return useMemo(() => {
        const links: FeedSheetLink[] = [];
        if (playlist && showsPlaylist) links.push({ key: 'playlist', label: playlist.label, icon: '/icons/music.svg', href: playlist.href });
        if (vendor) {
            // "DJ", because the type name "Music" would match the playlist in Greek.
            const label = vendor.vendorType === 'MUSIC' ? vendors('musicTab') : vendors(`types.${vendor.vendorType}`);
            links.push({ key: 'vendor', label, icon: VENDOR_TYPE_ICONS[vendor.vendorType], href: vendor.href });
        }
        if (rsvp) links.push({ key: 'rsvp', label: rsvp.label, icon: '/icons/rsvp.png', href: rsvp.href });
        if (inviteShare.available) {
            links.push({
                key: 'share',
                label: inviteShare.copied ? t('inviteCopied') : t('shareInvite'),
                icon: inviteShare.copied ? Check : Share2,
                onSelect: inviteShare.share,
            });
        }
        const tools: FeedSheetLink[] = context.items.map((item) => ({
            key: item.key,
            label: item.label,
            icon: item.icon,
            onSelect: () => context.open(item.href),
        }));
        return { links, tools, toolsLabel: context.label };
    }, [context, inviteShare.available, inviteShare.copied, inviteShare.share, playlist, rsvp, showsPlaylist, t, vendor, vendors]);
}
