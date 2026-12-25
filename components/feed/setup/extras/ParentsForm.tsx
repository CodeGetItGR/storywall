'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { FORM_STACK } from '@/components/feed/setup/setupStyles';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import { isCouple } from '@/lib/invitationSetup/config';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The parents of each of the two, in one field a side; a baby's own, one a field.
export function ParentsForm({ wizard }: SetupFormProps) {
    return (
        <div className={FORM_STACK}>
            <SideParents wizard={wizard} side="parentA" name={wizard.draft.values.names[0]} />
            <SideParents wizard={wizard} side="parentB" name={wizard.draft.values.names[1]} />
        </div>
    );
}

function SideParents({ wizard, side, name }: SetupFormProps & { side: 'parentA' | 'parentB'; name: string }) {
    const t = useTranslations('InvitationSetup');
    const tStart = useTranslations('SectionStart.text');
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'parentsPhoto');
    const parents = section?.data[side];
    const change = useCallback(
        (value: string) =>
            edit(({ data }) => {
                    data[side].name = value;
                }),
        [edit, side],
    );

    const label = isCouple(wizard.draft.context.eventType)
        ? t('parentsOf', { name: name.trim() || parents?.label || '' })
        : parents?.label.trim() || tStart(side === 'parentA' ? 'dad' : 'mom');

    return <SetupField label={label} part={`${side}.name`} value={parents?.name ?? ''} onChange={change} maxLength={300} />;
}
