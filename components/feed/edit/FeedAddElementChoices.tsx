'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { FeedAddRowButton } from '@/components/feed/edit/FeedAddRowButton';
import { addedElementIcon, type AddedElementKind } from '@/lib/invitation/addedElements';

const LABEL_KEYS = { spacer: 'sections.addSpacer', link: 'sections.addLink' } as const;

type FeedAddElementChoicesProps = {
    kinds: readonly AddedElementKind[];
    onAdd: (kind: AddedElementKind) => void;
};

// The spacer and link button at the top of the feed editor's "+" sheet, added to the end of the section above
// (KAN-336, KAN-337). Plain rows with a gradient icon, like the sheet's sections.
export function FeedAddElementChoices({ kinds, onAdd }: FeedAddElementChoicesProps) {
    const t = useTranslations('InvitationEditor');
    if (kinds.length === 0) return null;

    return (
        <ul className="flex flex-col">
            {kinds.map((kind) => (
                <li key={kind} className="flex">
                    <AddElementChoice kind={kind} label={t(LABEL_KEYS[kind])} onAdd={onAdd} />
                </li>
            ))}
        </ul>
    );
}

type AddElementChoiceProps = { kind: AddedElementKind; label: string; onAdd: (kind: AddedElementKind) => void };

function AddElementChoice({ kind, label, onAdd }: AddElementChoiceProps) {
    const add = useCallback(() => onAdd(kind), [kind, onAdd]);
    return <FeedAddRowButton icon={addedElementIcon(kind)} name={label} onClick={add} />;
}
