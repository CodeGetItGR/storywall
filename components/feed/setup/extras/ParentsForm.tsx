'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { FORM_STACK } from '@/components/feed/setup/setupStyles';
import { useInvitationSetupSection } from '@/hooks/useInvitationSetupSection';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// A baby's parents, one a field. A couple's are in its own form.
export function ParentsForm({ wizard }: SetupFormProps) {
    return (
        <div className={FORM_STACK}>
            <Parent wizard={wizard} side="parentA" />
            <Parent wizard={wizard} side="parentB" />
        </div>
    );
}

function Parent({ wizard, side }: SetupFormProps & { side: 'parentA' | 'parentB' }) {
    const tStart = useTranslations('SectionStart.text');
    const { section, edit } = useInvitationSetupSection(wizard.draft, 'parentsPhoto');
    const parent = section?.data[side];
    const change = useCallback(
        (value: string) =>
            edit(({ data }) => {
                    data[side].name = value;
                }),
        [edit, side],
    );

    const label = parent?.label.trim() || tStart(side === 'parentA' ? 'dad' : 'mom');

    return <SetupField label={label} part={`${side}.name`} value={parent?.name ?? ''} onChange={change} maxLength={300} />;
}
