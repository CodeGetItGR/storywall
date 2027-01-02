'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupField } from '@/components/feed/setup/SetupFields';
import { SetupAddRow, SetupRemoveRow } from '@/components/feed/setup/SetupRowButtons';
import { setupPersonFieldId, useInvitationSetupPeople } from '@/hooks/useInvitationSetupPeople';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import type { SetupPeopleList } from '@/lib/invitationSetup/sectionEdits';

// The wedding's sponsors.
export function SponsorsForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    return <PeopleForm wizard={wizard} list="sponsors" addLabel={t('addSponsor')} />;
}

// The baby's godparents.
export function GodparentsForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    return <PeopleForm wizard={wizard} list="godparents" addLabel={t('addGodparent')} />;
}

// One field a person.
function PeopleForm({ wizard, list, addLabel }: SetupFormProps & { list: SetupPeopleList; addLabel: string }) {
    const { people, canAdd, canRemove, addButton, setName, add, remove } = useInvitationSetupPeople(wizard.draft, list);

    return (
        <div className="flex flex-col items-start gap-2.5">
            {/* People */}
            <ul className="flex w-full flex-col gap-2.5">
                {people.map(({ id, name }) => (
                    <PersonRow key={id} id={id} part={`${list}.${id}.name`} name={name} onName={setName} onRemove={canRemove ? remove : null} />
                ))}
            </ul>

            {/* One more */}
            {canAdd && <SetupAddRow ref={addButton} label={addLabel} onAdd={add} />}
        </div>
    );
}

type PersonRowProps = {
    id: string;
    part: string;
    name: string;
    onName: (id: string, name: string) => void;
    // null: the only one.
    onRemove: ((id: string) => void) | null;
};

function PersonRow({ id, part, name, onName, onRemove }: PersonRowProps) {
    const t = useTranslations('SectionStart.hints');
    const change = useCallback((value: string) => onName(id, value), [id, onName]);
    const remove = useCallback(() => onRemove?.(id), [id, onRemove]);

    return (
        <li className="flex items-end gap-1">
            <SetupField
                id={setupPersonFieldId(id)}
                label={t('fullName')}
                part={part}
                value={name}
                onChange={change}
                maxLength={300}
                className="flex-1"
            />
            {onRemove && <SetupRemoveRow onRemove={remove} className="mb-1" />}
        </li>
    );
}
