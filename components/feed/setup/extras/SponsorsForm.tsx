'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { SetupAddRow, SetupRemoveRow } from '@/components/feed/setup/SetupRowButtons';
import { setupSponsorFieldId, useInvitationSetupSponsors } from '@/hooks/useInvitationSetupSponsors';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';

// The wedding's sponsors, one field a person.
export function SponsorsForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const { people, canAdd, canRemove, addButton, setName, add, remove } = useInvitationSetupSponsors(wizard.draft);

    return (
        <div className="flex flex-col items-start gap-2.5">
            {/* People */}
            <ul className="flex w-full flex-col gap-2.5">
                {people.map(({ id, name }) => (
                    <SponsorRow key={id} id={id} name={name} onName={setName} onRemove={canRemove ? remove : null} />
                ))}
            </ul>

            {/* One more */}
            {canAdd && <SetupAddRow ref={addButton} label={t('addSponsor')} onAdd={add} />}
        </div>
    );
}

type SponsorRowProps = {
    id: string;
    name: string;
    onName: (id: string, name: string) => void;
    // null: the only one.
    onRemove: ((id: string) => void) | null;
};

function SponsorRow({ id, name, onName, onRemove }: SponsorRowProps) {
    const t = useTranslations('SectionStart.hints');
    const change = useCallback((value: string) => onName(id, value), [id, onName]);
    const remove = useCallback(() => onRemove?.(id), [id, onRemove]);

    return (
        <li className="flex items-end gap-1">
            <SetupField id={setupSponsorFieldId(id)} label={t('fullName')} value={name} onChange={change} maxLength={300} className="flex-1" />
            {onRemove && <SetupRemoveRow onRemove={remove} className="mb-1" />}
        </li>
    );
}
