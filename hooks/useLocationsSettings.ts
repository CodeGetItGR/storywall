'use client';

import { useCallback } from 'react';

import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { setWelcomeEnabled } from '@/lib/invitation/sectionSettingsEdits';

// The switch that shows or hides the welcome place.
export function useLocationsSettings({ section, edit }: SettingsScope<SectionOf<'locations'>>) {
    const setWelcome = useCallback((enabled: boolean) => edit(setWelcomeEnabled(section.id, enabled)), [edit, section.id]);

    return { welcome: section.data.welcomeEnabled, setWelcome };
}
