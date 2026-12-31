'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

import { useAdminLeaveGuard } from '@/hooks/useAdminLeaveGuard';
import { useSaveEventTypeModuleChoices } from '@/hooks/useEventTypeModuleChoices';
import { useModuleChoiceText } from '@/hooks/useModuleChoiceText';
import { adminErrorMessageKey, adminServerDetail } from '@/lib/adminUtils';
import type { EventTypeConvention, EventTypeModuleChoicesDto } from '@/lib/api/types';
import {
    alwaysThere,
    choiceChanges,
    flipChoice,
    isInBothProducts,
    isOn,
    type ModuleCard,
    type ModuleChoice,
    type ModuleFlip,
    switchesOf,
    withFlips,
} from '@/lib/eventTypeModules';

// What an event type's products have, while an admin flips switches. Saved together.
export function useModulesTab(eventType: EventTypeConvention, choices: EventTypeModuleChoicesDto) {
    const t = useTranslations('AdminPage.eventTypesPage.modules');
    const tErrors = useTranslations('AdminPage.errors');
    const { nameOf, aboutOf } = useModuleChoiceText(eventType);
    const [flips, setFlips] = useState<readonly ModuleFlip[]>([]);
    const { mutate, reset, error, isPending: isSaving } = useSaveEventTypeModuleChoices(eventType);
    const wanted = withFlips(choices, flips);
    const changes = choiceChanges(choices, wanted);
    const isChanged = changes.on.length + changes.off.length > 0;

    const nameWithProduct = (choice: ModuleChoice) =>
        isInBothProducts(choices, choice)
            ? t('inProduct', { name: nameOf(choice), product: t(`cards.${choice.list === 'invitation' ? 'invitation' : 'socialFeed'}.name`) })
            : nameOf(choice);
    const named = (list: ModuleChoice[]) => list.map(nameWithProduct).join(', ');
    const summary = [
        changes.on.length > 0 && t('turnedOn', { names: named(changes.on) }),
        changes.off.length > 0 && t('turnedOff', { names: named(changes.off) }),
    ]
        .filter(Boolean)
        .join(' ');

    const undo = useCallback(() => {
        reset();
        setFlips([]);
    }, [reset]);
    const flip = (choice: ModuleChoice) => {
        reset();
        setFlips(flipChoice(flips, choice, !isOn(wanted, choice)));
    };
    const save = () => mutate(flips, { onSuccess: () => setFlips([]) });
    const leaveGuard = useAdminLeaveGuard(isChanged, undo);

    return {
        always: (card: ModuleCard) => alwaysThere(choices, card).map(nameOf).join(', '),
        rows: (card: ModuleCard) =>
            switchesOf(choices, card).map((choice) => ({ choice, name: nameOf(choice), about: aboutOf(choice), isOn: isOn(wanted, choice) })),
        flip,
        bar: {
            isShown: isChanged || isSaving,
            summary,
            problems: error ? [adminServerDetail(error) ?? tErrors(adminErrorMessageKey(error))] : [],
            isSaving,
            undo,
            save,
        },
        leaveGuard,
    };
}

export type ModuleRow = ReturnType<ReturnType<typeof useModulesTab>['rows']>[number];
