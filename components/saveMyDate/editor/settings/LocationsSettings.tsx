'use client';

import { useTranslations } from 'next-intl';

import { SettingsGroup, SettingsToggle } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { useLocationsSettings } from '@/hooks/useLocationsSettings';
import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';

// Whether the welcome place shows (old location map panel). The map links are edited on the page.
export function LocationsSettings({ scope }: { scope: SettingsScope<SectionOf<'locations'>> }) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const locations = useLocationsSettings(scope);

    return (
        <>
            {/* Welcome */}
            <SettingsGroup>
                <SettingsToggle label={t('showWelcome')} checked={locations.welcome} onChange={locations.setWelcome} />
            </SettingsGroup>
        </>
    );
}
