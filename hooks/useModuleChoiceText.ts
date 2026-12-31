'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { useFeedSectionName } from '@/hooks/useFeedSectionName';
import { useModuleCopy } from '@/hooks/useModuleCopy';
import type { EventTypeConvention } from '@/lib/api/types';
import type { ModuleChoice } from '@/lib/eventTypeModules';
import { SECTION_TYPES } from '@/lib/invitation/sections';

type NamedSection = Parameters<ReturnType<typeof useFeedSectionName>['sectionName']>[0];

// A module's or a section's name, as hosts of the event type see it, and the line on what it is.
export function useModuleChoiceText(eventType: EventTypeConvention) {
    const t = useTranslations('AdminPage.eventTypesPage.modules.about');
    const moduleCopy = useModuleCopy(eventType);
    const { sectionName } = useFeedSectionName(eventType);

    const nameOf = useCallback(
        ({ list, key }: ModuleChoice) => {
            if (list !== 'sections') return moduleCopy(key).name;
            // A section from a newer server than this page.
            return (SECTION_TYPES as readonly string[]).includes(key) ? sectionName(key as NamedSection) : key;
        },
        [moduleCopy, sectionName],
    );
    const aboutOf = useCallback(
        ({ list, key }: ModuleChoice) => {
            const path = `${list === 'sections' ? 'sections' : 'modules'}.${key}`;
            return t.has(path as Parameters<typeof t>[0]) ? t(path as Parameters<typeof t>[0]) : null;
        },
        [t],
    );

    return { nameOf, aboutOf };
}
