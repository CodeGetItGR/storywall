'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { useListSettings } from '@/hooks/useListSettings';
import type { SectionOf, SettingsScope } from '@/hooks/useSectionSettingsPanel';
import { addGraduateFact, type ListItem, removeGraduateFact, setGraduateFact } from '@/lib/invitation/listEdits';
import { type Graduate, GRADUATE_MAX_FACTS } from '@/lib/invitation/sections';

const NO_FACTS: readonly string[] = [];

// A Graduation event's graduates on the feed's cover (KAN-306): rows by name, and the open one's name, degree,
// university and up to three fun facts. Their photos stay on the top itself.
export function useCoverGraduatesSettings(scope: SettingsScope<SectionOf<'feedCover'>>) {
    const t = useTranslations('InvitationEditor');
    const { section, edit } = scope;
    const labelOf = useCallback((graduate: ListItem<'coverGraduates'>) => graduate.name.trim() || t('sectionSettings.untitled'), [t]);
    const list = useListSettings(scope, 'coverGraduates', labelOf);

    const facts = useCallback((graduate: Graduate) => graduate.facts ?? NO_FACTS, []);
    const canAddFact = useCallback((graduate: Graduate) => (graduate.facts?.length ?? 0) < GRADUATE_MAX_FACTS, []);
    const addFact = useCallback((graduateId: string) => edit(addGraduateFact(section.id, graduateId)), [edit, section.id]);
    const setFact = useCallback(
        (graduateId: string, index: number, text: string) => edit(setGraduateFact(section.id, graduateId, index, text)),
        [edit, section.id],
    );
    const removeFact = useCallback((graduateId: string, index: number) => edit(removeGraduateFact(section.id, graduateId, index)), [edit, section.id]);

    return {
        list,
        title: t('sectionNames.graduates'),
        addLabel: t('sectionSettings.addGraduate'),
        setName: list.fieldSaver('name'),
        setDegree: list.fieldSaver('degree'),
        setUniversity: list.fieldSaver('university'),
        facts,
        canAddFact,
        addFact,
        setFact,
        removeFact,
    };
}
