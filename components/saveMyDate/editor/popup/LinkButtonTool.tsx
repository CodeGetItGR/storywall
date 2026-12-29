'use client';

import { useTranslations } from 'next-intl';
import { type MouseEvent, useCallback } from 'react';
import { flushSync } from 'react-dom';

import { EventLockNote } from '@/components/saveMyDate/editor/EventLockNote';
import { ValuePopup } from '@/components/saveMyDate/editor/popup/ValuePopup';
import { SettingsTextField } from '@/components/saveMyDate/editor/settings/SettingsTextField';
import { useValuePopup } from '@/hooks/useValuePopup';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import type { EventFieldLinks } from '@/lib/invitation/eventData';
import type { EventFieldSource } from '@/lib/invitation/eventLinks';
import { isMapField, type LinkButtonTarget, saveLinkButton } from '@/lib/invitation/linkButtons';
import { cn } from '@/lib/utils';

type LinkButtonToolProps = {
    target: LinkButtonTarget;
    edit: InvitationEditorState['edit'];
    // The page's own button classes, so it keeps its look.
    className: string;
    // What a design made of files calls the button (data-part), so its own styles reach it.
    part?: string;
    // A place the event fills (placeFieldLock): the popup shows where to change it instead of the field.
    lock?: EventFieldSource | null;
    fieldLinks?: EventFieldLinks | null;
};

// A stays or Places link button in edit mode: a tap opens the popup with its one link (KAN-326).
export function LinkButtonTool({ target, edit, className, part, lock = null, fieldLinks = null }: LinkButtonToolProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const popup = useValuePopup();
    const { open, finish, isOpen } = popup;
    const source = target.kind === 'eventPlace' ? target.source : lock;
    const isEmpty = target.kind !== 'eventPlace' && target.value.trim() === '';

    // Opens within the tap, so a phone shows its keyboard. Tapped again, it saves and closes.
    const onToggle = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            event.stopPropagation();
            if (isOpen) {
                finish();
                return;
            }
            const control = event.currentTarget;
            flushSync(() => open(control));
        },
        [finish, isOpen, open],
    );

    const save = useCallback(
        (value: string) => {
            if (target.kind !== 'eventPlace') edit(saveLinkButton(target, value));
        },
        [edit, target],
    );

    return (
        <>
            <button
                type="button"
                data-part={part}
                className={cn(className, 'link-button-tool')}
                data-empty={isEmpty || undefined}
                aria-expanded={isOpen}
                onClick={onToggle}
            >
                {target.label}
            </button>
            {/* Popup */}
            {isOpen && popup.anchor && (
                <ValuePopup anchor={popup.anchor} label={target.label} onClose={popup.close} finishRef={popup.finishRef}>
                    {target.kind === 'eventPlace' || source ? (
                        /* From the event */
                        <EventLockNote source={source ?? 'settings'} href={source ? fieldLinks?.[source] : undefined} />
                    ) : (
                        /* Link */
                        <SettingsTextField
                            label={t(target.kind === 'stay' && target.field === 'website' ? 'website' : 'mapLink')}
                            value={target.value}
                            onSave={save}
                            isLink
                            hint={isMapField(target) ? t('mapHint') : undefined}
                        />
                    )}
                </ValuePopup>
            )}
        </>
    );
}
