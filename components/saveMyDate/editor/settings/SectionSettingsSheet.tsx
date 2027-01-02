'use client';

import { Dialog } from '@base-ui/react/dialog';
import { type ReactNode, type Ref, useCallback } from 'react';

import { SectionSettingsDone } from '@/components/saveMyDate/editor/settings/SectionSettingsPanel';
import { typesOnPage } from '@/lib/pageTyping';
import { letDragKeysThrough } from '@/lib/sortableKeys';

type SectionSettingsSheetProps = {
    open: boolean;
    title: string;
    // Drawn in the title's place (tabs); the title then only names the sheet for screen readers.
    heading?: ReactNode;
    // The part that scrolls.
    scrollRef?: Ref<HTMLDivElement>;
    onClose: () => void;
    children: ReactNode;
};

// A section's settings on phones and tablets: a sheet over the lower part of
// the screen. The canvas above stays in view and live, so a change shows as
// it's made; tapping the canvas leaves the sheet open. Closing while the host types on the page leaves the focus
// there, so the keyboard stays up.
export function SectionSettingsSheet({ open, title, heading, scrollRef, onClose, children }: SectionSettingsSheetProps) {
    const onOpenChange = useCallback((next: boolean) => !next && onClose(), [onClose]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange} modal={false} disablePointerDismissal>
            <Dialog.Portal>
                <Dialog.Popup
                    finalFocus={keepPageTyping}
                    onKeyDown={letDragKeysThrough}
                    className="smd-editor fixed inset-x-0 bottom-0 z-40 mx-auto flex max-h-[min(60svh,560px)] w-full max-w-xl flex-col rounded-t-[20px] border border-b-0 border-(--smd-editor-panel-line) bg-(--smd-editor-panel) text-[12.5px] text-(--smd-editor-text) shadow-[0_-18px_40px_rgba(0,0,0,0.45)] transition-transform duration-200 outline-none data-ending-style:translate-y-full data-starting-style:translate-y-full"
                >
                    {/* Header */}
                    <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-2">
                        <Dialog.Title className={heading ? 'sr-only' : 'truncate text-[14px] font-bold text-white'}>{title}</Dialog.Title>
                        {heading}
                        <Dialog.Close render={<SectionSettingsDone />} />
                    </div>

                    {/* Settings */}
                    <div
                        ref={scrollRef}
                        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]"
                    >
                        {children}
                    </div>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

// Back to the button that opened the sheet, unless the host is typing on the page.
function keepPageTyping(): boolean {
    return !typesOnPage(document.activeElement);
}
