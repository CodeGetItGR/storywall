'use client';

import { BriefcaseBusiness, CalendarDays, type LucideIcon, Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';

import { useBusinessSections } from '@/hooks/useBusinessSections';
import { type BusinessSectionKey, scrollToBusinessSection } from '@/lib/businessSections';
import { initialsFromName } from '@/lib/utils';
import { useAccountPanel } from '@/providers/AccountPanelProvider';
import { useAuth } from '@/providers/AuthProvider';

const SECTION_ICONS: Record<BusinessSectionKey, LucideIcon> = {
    events: CalendarDays,
    services: BriefcaseBusiness,
    contact: Mail,
};

export type BusinessBarSection = { key: BusinessSectionKey; label: string; icon: LucideIcon; jump: () => void };

// The business page's phone bar (KAN-320): the page's sections as icons, named after their headings, around Home,
// then the account. No sections while the page has none.
export function useBusinessPageBar() {
    const t = useTranslations('MobileTabBar');
    const page = useTranslations('BusinessPage');
    const { user } = useAuth();
    const { open: accountOpen, openAccount } = useAccountPanel();
    const keys = useBusinessSections();

    const sections = useMemo(() => {
        const byKey = new Map<BusinessSectionKey, BusinessBarSection>(
            keys.map((key) => [key, { key, label: page(`${key}.title`), icon: SECTION_ICONS[key], jump: () => scrollToBusinessSection(key) }]),
        );
        return { events: byKey.get('events') ?? null, services: byKey.get('services') ?? null, contact: byKey.get('contact') ?? null };
    }, [keys, page]);

    return {
        labels: { home: t('items.home'), account: t('openAccount'), bar: t('eventNavigation') },
        account: {
            open: accountOpen,
            openAccount,
            initials: user ? initialsFromName(`${user.firstName} ${user.lastName}`) : '?',
            avatarUrl: user?.profilePictureUrl ?? null,
        },
        sections,
    };
}
