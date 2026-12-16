'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

import { AddElementChoices } from '@/components/saveMyDate/editor/sections/AddElementChoices';
import { Modal, type ModalFinalFocus } from '@/components/ui/modal';
import type { AddedElementKind } from '@/lib/invitation/addedElements';
import type { NewSectionType } from '@/lib/invitation/newSection';
import { sectionNameKey } from '@/lib/invitation/sectionNames';

type AddSectionSheetProps = {
    open: boolean;
    types: NewSectionType[];
    // The draft's event type, which names the schedule (sectionNameKey). A theme has none.
    eventType?: string | null;
    onAdd: (type: NewSectionType) => void;
    // The spacer and link button, added to the end of the section above the "+" (none above the first section).
    elementKinds?: readonly AddedElementKind[];
    onAddElement?: (kind: AddedElementKind) => void;
    // Where focus goes as the sheet closes: a new link's text, else back to the "+".
    finalFocus?: ModalFinalFocus;
    onClose: () => void;
};

const NO_KINDS: readonly AddedElementKind[] = [];
const NOTHING = () => {};

// The sections the host may add at the "+" they pressed, under the spacer and link button.
export function AddSectionSheet({
    open,
    types,
    eventType,
    onAdd,
    elementKinds = NO_KINDS,
    onAddElement = NOTHING,
    finalFocus,
    onClose,
}: AddSectionSheetProps) {
    const t = useTranslations('InvitationEditor');

    return (
        <Modal open={open} onClose={onClose} variant="sheet" ariaLabel={t('sections.add')} closeLabel={t('close')} finalFocus={finalFocus}>
            <Modal.Body className="flex flex-col gap-4 px-5 pt-5 pb-8 text-sm text-ink">
                {/* Title */}
                <h2 className="pr-10 text-base font-semibold">{t('sections.add')}</h2>

                {/* Spacer and link button */}
                <AddElementChoices kinds={elementKinds} look="filled" onAdd={onAddElement} />

                {/* Sections */}
                {types.length > 0 ? (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {types.map((type) => (
                            <li key={type}>
                                <AddSectionOption type={type} name={t(sectionNameKey(type, eventType))} onAdd={onAdd} />
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="text-ink-muted">{t('sections.nothingToAdd')}</p>
                )}
            </Modal.Body>
        </Modal>
    );
}

type AddSectionOptionProps = {
    type: NewSectionType;
    name: string;
    onAdd: (type: NewSectionType) => void;
};

// One section in the list.
function AddSectionOption({ type, name, onAdd }: AddSectionOptionProps) {
    const add = useCallback(() => onAdd(type), [onAdd, type]);

    return (
        <button
            type="button"
            onClick={add}
            className="flex min-h-12 w-full items-center rounded-xl bg-surface-muted px-4 py-2 text-left font-medium transition-colors hover:bg-border focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
            {name}
        </button>
    );
}
