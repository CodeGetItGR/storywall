'use client';

import { type MouseEvent, type ReactNode, useCallback } from 'react';
import { flushSync } from 'react-dom';

import { ValuePopup } from '@/components/saveMyDate/editor/popup/ValuePopup';
import { ContactLinkField } from '@/components/saveMyDate/editor/settings/ContactLinkFields';
import { useValuePopup } from '@/hooks/useValuePopup';
import type { ContactLinkKey, ContactLinkTarget } from '@/lib/invitation/contactLinks';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';
import { setContactLink, setPartnerContactLink } from '@/lib/invitation/sectionSettingsEdits';

type ContactLinkToolProps = {
    target: ContactLinkTarget;
    edit: InvitationEditorState['edit'];
    // The round icon the page draws.
    children: ReactNode;
};

// A contact icon in edit mode: a tap opens the popup with that one link (KAN-326).
export function ContactLinkTool({ target, edit, children }: ContactLinkToolProps) {
    const popup = useValuePopup();
    const { open } = popup;
    const { sectionId, partner } = target;

    // Opens within the tap, so a phone shows its keyboard.
    const onOpen = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            event.stopPropagation();
            const control = event.currentTarget;
            flushSync(() => open(control));
        },
        [open],
    );

    const save = useCallback(
        (key: ContactLinkKey, value: string) =>
            edit(partner ? setPartnerContactLink(sectionId, partner, key, value) : setContactLink(sectionId, key, value)),
        [edit, partner, sectionId],
    );

    return (
        <>
            <button type="button" className="contact-icon-button" aria-label={target.label} aria-expanded={popup.isOpen} onClick={onOpen}>
                {children}
            </button>
            {/* Popup */}
            {popup.isOpen && (
                <ValuePopup anchor={popup.anchor} onClose={popup.close}>
                    <ContactLinkField linkKey={target.key} value={target.value} onSave={save} />
                </ValuePopup>
            )}
        </>
    );
}
