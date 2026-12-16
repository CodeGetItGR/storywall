'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { FeedAddRowButton } from '@/components/feed/edit/FeedAddRowButton';
import { type AddedElementKind, addedElementIcon } from '@/lib/invitation/addedElements';

const LABEL_KEYS = { spacer: 'sections.addSpacer', link: 'sections.addLink' } as const;

// feed: plain rows with a gradient icon, like the feed sheet's sections. filled: the invitation sheet's filled rows.
export type AddElementChoicesLook = 'feed' | 'filled';

type AddElementChoicesProps = {
    kinds: readonly AddedElementKind[];
    look: AddElementChoicesLook;
    onAdd: (kind: AddedElementKind) => void;
};

// The spacer and link button at the top of the "+" sheet, added to the end of the section above (KAN-336, KAN-337).
// Both editors' sheets show them, as rows in the sheet's own style.
export function AddElementChoices({ kinds, look, onAdd }: AddElementChoicesProps) {
    const t = useTranslations('InvitationEditor');
    if (kinds.length === 0) return null;

    return (
        <ul className={look === 'feed' ? 'flex flex-col' : 'grid grid-cols-1 gap-2 sm:grid-cols-2'}>
            {kinds.map((kind) => (
                <li key={kind} className="flex">
                    <AddElementChoice kind={kind} look={look} label={t(LABEL_KEYS[kind])} onAdd={onAdd} />
                </li>
            ))}
        </ul>
    );
}

type AddElementChoiceProps = { kind: AddedElementKind; look: AddElementChoicesLook; label: string; onAdd: (kind: AddedElementKind) => void };

function AddElementChoice({ kind, look, label, onAdd }: AddElementChoiceProps) {
    const add = useCallback(() => onAdd(kind), [kind, onAdd]);
    if (look === 'feed') return <FeedAddRowButton icon={addedElementIcon(kind)} name={label} onClick={add} />;

    return (
        <button
            type="button"
            onClick={add}
            aria-label={label}
            className="flex min-h-12 w-full items-center gap-3 rounded-xl bg-surface-muted px-4 py-2 text-left font-medium transition-colors hover:bg-border focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
            <Image src={addedElementIcon(kind)} alt={label} width={24} height={24} className="h-6 w-6 shrink-0" unoptimized />
            <span aria-hidden="true">{label}</span>
        </button>
    );
}
