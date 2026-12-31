'use client';

import { Palette } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { VisitorStatusScreen } from '@/components/feed/visitor/VisitorStatusScreen';
import { routes } from '@/lib/routes';

// The link names no design, or one that isn't offered any more.
export function VisitorDesignMissing() {
    const t = useTranslations('ApiErrors');
    const tNav = useTranslations('MobileTabBar.items');

    return <VisitorStatusScreen icon={Palette} title={t('themePresetNotSelectable')} action={{ href: routes.landing, label: tNav('home') }} />;
}
