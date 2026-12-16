'use client';

import { Link2, type LucideIcon, MoveVertical } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { AddedElementKind } from '@/lib/invitation/addedElements';

const ICONS: Record<AddedElementKind, LucideIcon> = { spacer: MoveVertical, link: Link2 };
const LABEL_KEYS = { spacer: 'sections.addSpacer', link: 'sections.addLink' } as const;

type AddElementChoicesProps = {
    kinds: readonly AddedElementKind[];
    onAdd: (kind: AddedElementKind) => void;
};

// The spacer and link button at the top of the "+" sheet, added to the end of the section above (KAN-336, KAN-337).
// Both editors' sheets show them.
export function AddElementChoices({ kinds, onAdd }: AddElementChoicesProps) {
    const t = useTranslations('InvitationEditor');
    if (kinds.length === 0) return null;

    return (
        <ul className="grid grid-cols-2 gap-2">
            {kinds.map((kind) => (
                <li key={kind}>
                    <AddElementChoice kind={kind} label={t(LABEL_KEYS[kind])} onAdd={onAdd} />
                </li>
            ))}
        </ul>
    );
}

type AddElementChoiceProps = { kind: AddedElementKind; label: string; onAdd: (kind: AddedElementKind) => void };

function AddElementChoice({ kind, label, onAdd }: AddElementChoiceProps) {
    const add = useCallback(() => onAdd(kind), [kind, onAdd]);
    const Icon = ICONS[kind];

    return (
        <button
            type="button"
            onClick={add}
            className="flex min-h-12 w-full items-center gap-2.5 rounded-xl bg-surface-muted px-4 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-border focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
            <Icon className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            {label}
        </button>
    );
}
