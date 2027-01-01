'use client';

import { Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback } from 'react';

import { SetupArea, SetupField } from '@/components/feed/setup/SetupFields';
import { SetupMapLink } from '@/components/feed/setup/SetupMapLink';
import { SetupAddRow, SetupRemoveRow } from '@/components/feed/setup/SetupRowButtons';
import { setupItemFieldId, setupItemRowId, type SetupListRow, useInvitationSetupList } from '@/hooks/useInvitationSetupList';
import { useInvitationSetupStay } from '@/hooks/useInvitationSetupStay';
import type { SetupFormProps } from '@/lib/invitationSetup/forms';
import { LIST_FIELDS, setupItemPath, type SetupListType } from '@/lib/invitationSetup/sectionEdits';

// The questions and answers.
export function FaqForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    return <ListForm wizard={wizard} type="faq" first={t('question')} second={t('answer')} add={t('addQuestion')} />;
}

// The places to stay.
export function StayForm({ wizard }: SetupFormProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const tHints = useTranslations('SectionStart.hints');
    const contact = useCallback((id: string, ensure: (id: string) => void) => <StayContact wizard={wizard} id={id} ensure={ensure} />, [wizard]);

    return (
        <ListForm
            wizard={wizard}
            type="accommodation"
            first={tHints('placeName')}
            second={tHints('address')}
            add={t('addStay')}
            oneLine
            extra={contact}
        />
    );
}

// How to reach a place to stay: each is optional, and the invitation shows the ones filled in.
function StayContact({ wizard, id, ensure }: SetupFormProps & { id: string; ensure: (id: string) => void }) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const { stay, website, mapLink, setPhone, setEmail, setWebsite, setMapLink, isLink } = useInvitationSetupStay(wizard.draft, id, ensure);
    const checkWebsite = useCallback((value: string) => (isLink(value) ? null : t('invalidLink')), [isLink, t]);
    const part = (field: string) => setupItemPath('accommodation', id, field);

    return (
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
            <SetupMapLink part={part('mapUrl')} value={mapLink} onChange={setMapLink} className="col-span-2" />
            <SetupField type="tel" label={t('contactLinks.phone')} part={part('phone')} value={stay?.phone ?? ''} onChange={setPhone} maxLength={300} />
            <SetupField type="email" label={t('contactLinks.email')} part={part('email')} value={stay?.email ?? ''} onChange={setEmail} maxLength={300} />
            <SetupField
                inputMode="url"
                label={t('website')}
                part={part('website')}
                value={website}
                onChange={setWebsite}
                check={checkWebsite}
                maxLength={2000}
                autoCapitalize="none"
                spellCheck={false}
                className="col-span-2"
            />
        </div>
    );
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
                            type={type}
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
    type: SetupListType;
    labels: readonly [string, string];
    oneLine: boolean;
    onChange: (id: string, field: 0 | 1, value: string) => void;
    // null: the only row.
    onRemove: ((id: string) => void) | null;
    children?: ReactNode;
};

function OpenRow({ row, type, labels, oneLine, onChange, onRemove, children }: OpenRowProps) {
    const setFirst = useCallback((value: string) => onChange(row.id, 0, value), [onChange, row.id]);
    const setSecond = useCallback((value: string) => onChange(row.id, 1, value), [onChange, row.id]);
    const remove = useCallback(() => onRemove?.(row.id), [onRemove, row.id]);
    const [firstPart, secondPart] = LIST_FIELDS[type].map((field) => setupItemPath(type, row.id, field));

    return (
        <li id={setupItemRowId(row.id)} tabIndex={-1} className="flex items-center gap-1 outline-none">
            <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-[20px] bg-[#f6f4f3] p-3.5">
                <SetupField
                    id={setupItemFieldId(row.id)}
                    label={labels[0]}
                    part={firstPart}
                    value={row.values[0]}
                    onChange={setFirst}
                    maxLength={1000}
                />
                {oneLine ? (
                    <SetupField label={labels[1]} part={secondPart} value={row.values[1]} onChange={setSecond} maxLength={1000} />
                ) : (
                    <SetupArea label={labels[1]} part={secondPart} rows={2} value={row.values[1]} onChange={setSecond} maxLength={2000} />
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
