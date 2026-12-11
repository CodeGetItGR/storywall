'use client';

import { BriefcaseBusiness, CalendarDays, type LucideIcon, Mail, Wrench } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';

import type { FeedSheetLink } from '@/hooks/useFeedSheetLinks';
import { type BusinessSectionKey, drawnBusinessSections, scrollToBusinessSection } from '@/lib/businessSections';
import { initialsFromName } from '@/lib/utils';
import { useAccountPanel } from '@/providers/AccountPanelProvider';
import { useAuth } from '@/providers/AuthProvider';

const SECTION_ICONS: Record<BusinessSectionKey, LucideIcon> = {
    events: CalendarDays,
    inEvent: Wrench,
    services: BriefcaseBusiness,
    contact: Mail,
};

// The business page's phone bar (KAN-320): ☰ with the page's sections, Home and the account.
export function useBusinessPageBar() {
    const t = useTranslations('MobileTabBar');
    const page = useTranslations('BusinessPage');
    const { user } = useAuth();
    const { open: accountOpen, openAccount } = useAccountPanel();
    const [sections, setSections] = useState<BusinessSectionKey[] | null>(null);
    // The list is read from the page as ☰ opens: the page's sections come and go as it loads.
    const openSheet = useCallback(() => setSections(drawnBusinessSections(document)), []);
    const closeSheet = useCallback(() => setSections(null), []);

    const links = useMemo(
        (): FeedSheetLink[] =>
            (sections ?? []).map((key) => ({
                key,
                label: page(`${key}.title`),
                icon: SECTION_ICONS[key],
                onSelect: () => scrollToBusinessSection(key),
            })),
        [page, sections],
    );

    return {
        labels: { home: t('items.home'), menu: t('menu'), account: t('openAccount'), bar: t('eventNavigation') },
        account: {
            open: accountOpen,
            openAccount,
            initials: user ? initialsFromName(`${user.firstName} ${user.lastName}`) : '?',
            avatarUrl: user?.profilePictureUrl ?? null,
        },
        sheet: { open: sections !== null, openSheet, closeSheet, links },
    };
}
