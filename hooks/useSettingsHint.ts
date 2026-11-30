'use client';

import { useCallback } from 'react';

import { useSectionHinter } from '@/hooks/useSectionHinter';
import type { SettingsScope } from '@/hooks/useSectionSettingsPanel';

// A settings field's placeholder: the same grey hint the section shows the host for that field (KAN-294).
export function useSettingsHint(scope: Pick<SettingsScope, 'section' | 'event'>): (path: string) => string | undefined {
    const hinter = useSectionHinter(scope.event?.eventType);
    const { section } = scope;
    return useCallback((path: string) => hinter(section, path), [hinter, section]);
}
