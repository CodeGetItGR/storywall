'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { SetupArea, SetupField } from '@/components/feed/setup/SetupFields';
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

// The names of a row's two fields, and what the button for one more says.
type ListFormProps = SetupFormProps & { type: SetupListType; first: string; second: string; add: string };

function ListForm({ wizard, type, first, second, add }: ListFormProps) {
    const list = useInvitationSetupList(wizard.draft, type);

    return (
        <div className="flex flex-col items-start gap-2.5">
            {/* Rows */}
            <ul className="flex w-full flex-col gap-2.5">
                {list.rows.map((row) =>
                    row.id === list.open ? (
                        <OpenRow key={row.id} row={row} labels={[first, second]} onChange={list.change} onRemove={list.canRemove ? list.remove : null} />
                    ) : (
                        <FoldedRow key={row.id} row={row} labels={[first, second]} onOpen={list.unfold} />
                    ),
                )}
            </ul>

            {/* One more */}
            {list.canAdd && (
                <button type="button" onClick={list.add} className="flex min-h-11 items-center gap-2.5 rounded-full pe-2 font-semibold text-ink focus-ring">
                    <span className="grid size-6.5 place-items-center rounded-full bg-[#fff0ec] text-[#d9503c]">
                        <Plus className="size-4" aria-hidden="true" />
                    </span>
                    {add}
                </button>
            )}
        </div>
    );
}

type OpenRowProps = {
    row: SetupListRow;
    labels: readonly [string, string];
    onChange: (id: string, field: 0 | 1, value: string) => void;
    // null: the only row.
    onRemove: ((id: string) => void) | null;
};

function OpenRow({ row, labels, onChange, onRemove }: OpenRowProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const setFirst = useCallback((value: string) => onChange(row.id, 0, value), [onChange, row.id]);
    const setSecond = useCallback((value: string) => onChange(row.id, 1, value), [onChange, row.id]);
    const remove = useCallback(() => onRemove?.(row.id), [onRemove, row.id]);

    return (
        <li className="flex items-center gap-1">
            <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-[20px] bg-[#f6f4f3] p-3.5">
                <SetupField id={setupItemFieldId(row.id)} label={labels[0]} value={row.values[0]} onChange={setFirst} maxLength={1000} />
                <SetupArea label={labels[1]} rows={2} value={row.values[1]} onChange={setSecond} maxLength={2000} />
            </div>
            {onRemove && (
                <button
                    type="button"
                    onClick={remove}
                    aria-label={t('remove')}
                    title={t('remove')}
                    className="-me-2.5 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted focus-ring transition-colors hover:bg-[#f6f4f3]"
                >
                    <Trash2 className="size-5" aria-hidden="true" />
                </button>
            )}
        </li>
    );
}

function FoldedRow({ row, labels, onOpen }: { row: SetupListRow; labels: readonly [string, string]; onOpen: (id: string) => void }) {
    const open = useCallback(() => onOpen(row.id), [onOpen, row.id]);
    return (
        <li>
            <button
                type="button"
                onClick={open}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[18px] bg-[#f6f4f3] px-4 py-3 text-start text-ink focus-ring"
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
