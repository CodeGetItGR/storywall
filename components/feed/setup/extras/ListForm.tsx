'use client';

import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';

import { SetupArea, SetupField } from '@/components/feed/setup/SetupFields';
import { SetupAddRow, SetupRemoveRow } from '@/components/feed/setup/SetupRowButtons';
import { setupItemFieldId, type SetupListRow, useInvitationSetupList } from '@/hooks/useInvitationSetupList';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import type { SetupListType } from '@/lib/invitationSetup/sectionEdits';

// The questions and answers.
export function FaqForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    return <ListForm wizard={wizard} type="faq" first={t('question')} second={t('answer')} add={t('addQuestion')} />;
}

// The places to stay.
export function StayForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const tHints = useTranslations('SectionStart.hints');
    return <ListForm wizard={wizard} type="accommodation" first={tHints('placeName')} second={tHints('address')} add={t('addStay')} />;
}

type ListFormProps = SetupFormProps & {
    type: SetupListType;
    // The names of a row's two fields, and what the button for one more says.
    first: string;
    second: string;
    add: string;
    // The second field is a line, not a text.
    oneLine?: boolean;
    // No other row opens or comes for now: an empty one is dropped then, and a photo may be on its way to it.
    locked?: boolean;
    // What goes under the open row's fields. ensure: puts the row in the invitation, before something is added to it.
    extra?: (id: string, ensure: (id: string) => void) => ReactNode;
};

export function ListForm({ wizard, type, first, second, add, oneLine = false, locked = false, extra }: ListFormProps) {
    const list = useInvitationSetupList(wizard.draft, type);

    return (
        <div className="flex flex-col items-start gap-2.5">
            {/* Rows */}
            <ul className="flex w-full flex-col gap-2.5">
                {list.rows.map((row) =>
                    row.id === list.open ? (
                        <OpenRow
                            key={row.id}
                            row={row}
                            labels={[first, second]}
                            oneLine={oneLine}
                            onChange={list.change}
                            onRemove={list.canRemove && !locked ? list.remove : null}
                        >
                            {extra?.(row.id, list.ensure)}
                        </OpenRow>
                    ) : (
                        <FoldedRow key={row.id} row={row} labels={[first, second]} disabled={locked} onOpen={list.unfold} />
                    ),
                )}
            </ul>

            {/* One more */}
            {list.canAdd && !locked && <SetupAddRow label={add} onAdd={list.add} />}
        </div>
    );
}

type OpenRowProps = {
    row: SetupListRow;
    labels: readonly [string, string];
    oneLine: boolean;
    onChange: (id: string, field: 0 | 1, value: string) => void;
    // null: the only row.
    onRemove: ((id: string) => void) | null;
    children?: ReactNode;
};

function OpenRow({ row, labels, oneLine, onChange, onRemove, children }: OpenRowProps) {
    const setFirst = useCallback((value: string) => onChange(row.id, 0, value), [onChange, row.id]);
    const setSecond = useCallback((value: string) => onChange(row.id, 1, value), [onChange, row.id]);
    const remove = useCallback(() => onRemove?.(row.id), [onRemove, row.id]);

    return (
        <li className="flex items-center gap-1">
            <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-[20px] bg-[#f6f4f3] p-3.5">
                <SetupField id={setupItemFieldId(row.id)} label={labels[0]} value={row.values[0]} onChange={setFirst} maxLength={1000} />
                {oneLine ? (
                    <SetupField label={labels[1]} value={row.values[1]} onChange={setSecond} maxLength={1000} />
                ) : (
                    <SetupArea label={labels[1]} rows={2} value={row.values[1]} onChange={setSecond} maxLength={2000} />
                )}
                {children}
            </div>
            {onRemove && <SetupRemoveRow onRemove={remove} />}
        </li>
    );
}

type FoldedRowProps = { row: SetupListRow; labels: readonly [string, string]; disabled: boolean; onOpen: (id: string) => void };

function FoldedRow({ row, labels, disabled, onOpen }: FoldedRowProps) {
    const open = useCallback(() => onOpen(row.id), [onOpen, row.id]);
    return (
        <li>
            <button
                type="button"
                onClick={open}
                disabled={disabled}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[18px] bg-[#f6f4f3] px-4 py-3 text-start text-ink focus-ring disabled:opacity-60"
            >
                <span className="grid gap-0.5">
                    <span className="truncate text-base font-semibold">{row.values[0].trim() || labels[0]}</span>
                    <span className="truncate text-sm text-ink-muted">{row.values[1].trim() || labels[1]}</span>
                </span>
                <Pencil className="size-4.5 text-ink-muted" aria-hidden="true" />
            </button>
        </li>
    );
}
