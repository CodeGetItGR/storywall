'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo } from 'react';

import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { graduatesStyleOf } from '@/lib/invitation/graduatesStyles';
import { GRADUATES_STYLES, type GraduatesStyle } from '@/lib/invitation/sections';
import { setGraduatesStyle } from '@/lib/invitation/sectionSettingsEdits';

// A Graduates block's look. Its graduates are the feed cover's (KAN-306): the top and the cover's settings edit them.
export function useGraduatesSettings(scope: SettingsScope<SectionOf<'graduates'>>) {
    const t = useTranslations('InvitationEditor');
    const { section, edit } = scope;
    const styles = useMemo(() => GRADUATES_STYLES.map((value) => ({ value, label: t(`sectionSettings.graduatesStyles.${value}`) })), [t]);
    const setStyle = useCallback((style: GraduatesStyle) => edit(setGraduatesStyle(section.id, style)), [edit, section.id]);

    return {
        styleLabel: t('sectionSettings.graduatesStyle'),
        styles,
        style: graduatesStyleOf(section.data),
        setStyle,
    };
}
