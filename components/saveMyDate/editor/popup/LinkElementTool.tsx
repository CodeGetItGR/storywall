'use client';

import { Link2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ElementRemoveButton } from '@/components/saveMyDate/editor/handles/ElementRemoveButton';
import { ValuePopup } from '@/components/saveMyDate/editor/popup/ValuePopup';
import { SettingsTextField } from '@/components/saveMyDate/editor/settings/SettingsTextField';
import { useLinkElementTool } from '@/hooks/useLinkElementTool';
import type { LinkElement } from '@/lib/invitation/addedElements';
import type { InvitationEditorState } from '@/lib/invitation/editorStore';

type LinkElementToolProps = {
    element: LinkElement;
    edit: InvitationEditorState['edit'];
};

// A link button a host added, in edit mode, in both editors (KAN-337): its text typed on the button, the 🔗 next to it
// opening the popup with its address, and its ✕. An empty text shows what guests see ("See more").
export function LinkElementTool({ element, edit }: LinkElementToolProps) {
    const t = useTranslations('InvitationEditor.sectionSettings');
    const tRenderer = useTranslations('InvitationRenderer');
    const { labelRef, save, onKeyDown, stopTap, isOpen, anchor, closeAddress, finishRef, toggleAddress, saveAddress } = useLinkElementTool(
        element,
        edit,
    );
    const fallback = tRenderer('linkFallback');

    return (
        <>
            {/* Beside a short button, under a long one, so they stay on the page */}
            <span className="flex max-w-full flex-wrap items-center justify-center gap-2">
                {/* Button: its text is typed here */}
                <span className="theme-btn cursor-text">
                    <span
                        ref={labelRef}
                        contentEditable="plaintext-only"
                        suppressContentEditableWarning
                        role="textbox"
                        aria-label={t('buttonText')}
                        aria-placeholder={fallback}
                        data-link-label={element.id}
                        data-placeholder={fallback}
                        onBlur={save}
                        onKeyDown={onKeyDown}
                        onClick={stopTap}
                        className="inline-block min-w-[1ch] outline-none empty:before:content-[attr(data-placeholder)]"
                    />
                </span>

                {/* Address and delete */}
                <span className="flex shrink-0 gap-1">
                    <button
                        type="button"
                        onClick={toggleAddress}
                        aria-label={t('link')}
                        title={t('link')}
                        aria-expanded={isOpen}
                        data-empty={element.url.trim() === '' || undefined}
                        className="z-10 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-ink shadow-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none data-empty:text-ink-muted"
                    >
                        <Link2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <ElementRemoveButton elementId={element.id} edit={edit} />
                </span>
            </span>

            {/* Address popup */}
            {isOpen && anchor && (
                <ValuePopup anchor={anchor} label={element.text || fallback} onClose={closeAddress} finishRef={finishRef}>
                    <SettingsTextField label={t('link')} value={element.url} onSave={saveAddress} isLink />
                </ValuePopup>
            )}
        </>
    );
}
