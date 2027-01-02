'use client';

import { SettingsChoices } from '@/components/saveMyDate/editor/settings/SettingsChoices';
import { SettingsGroup } from '@/components/saveMyDate/editor/settings/SettingsControls';
import { useGraduatesSettings } from '@/hooks/useGraduatesSettings';
import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';

// The Graduates block's style. Its graduates are edited on the top and in the cover's settings (KAN-306).
export function GraduatesSettings({ scope }: { scope: SettingsScope<SectionOf<'graduates'>> }) {
    const { styleLabel, styles, style, setStyle } = useGraduatesSettings(scope);

    return (
        // Style
        <SettingsGroup>
            <SettingsChoices label={styleLabel} choices={styles} value={style} onChange={setStyle} columns={3} />
        </SettingsGroup>
    );
}
