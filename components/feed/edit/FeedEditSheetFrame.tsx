'use client';

import '@/components/saveMyDate/editor/editor.css';

import { Dialog } from '@base-ui/react/dialog';
import { type ReactNode, type Ref, useCallback } from 'react';

import { SectionSettingsDone } from '@/components/saveMyDate/editor/settings/SectionSettingsPanel';
import { SectionSettingsSheet } from '@/components/saveMyDate/editor/settings/SectionSettingsSheet';
import { letDragKeysThrough } from '@/lib/sortableKeys';
import { cn } from '@/lib/utils';

type FeedEditSheetFrameProps = {
    open: boolean;
    title: string;
    // Drawn in the title's place (tabs), and kept in view while the settings scroll; the title then only names the
    // sheet for screen readers.
    heading?: ReactNode;
    // The part that scrolls.
    scrollRef?: Ref<HTMLDivElement>;
    isDesktop: boolean;
    // Another panel stands at the right of the screen (an admin's theme): this one opens beside it.
    besidePanel?: boolean;
    onClose: () => void;
    initialFocus?: () => boolean;
    finalFocus?: () => HTMLElement | null | false;
    children: ReactNode;
};

// Edit mode's settings surface: a panel at the right on desktop, a sheet over the lower screen on
// phones; the feed above stays live either way.
export function FeedEditSheetFrame({
    open,
    title,
    heading,
    scrollRef,
    isDesktop,
    besidePanel = false,
    onClose,
    initialFocus,
    finalFocus,
    children,
}: FeedEditSheetFrameProps) {
    if (!isDesktop) {
        return (
            <SectionSettingsSheet
                open={open}
                title={title}
                heading={heading}
                scrollRef={scrollRef}
                onClose={onClose}
                initialFocus={initialFocus}
                finalFocus={finalFocus}
            >
                {children}
            </SectionSettingsSheet>
        );
    }

    return (
        <FeedEditPanel
            open={open}
            title={title}
            heading={heading}
            scrollRef={scrollRef}
            besidePanel={besidePanel}
            onClose={onClose}
            initialFocus={initialFocus}
            finalFocus={finalFocus}
        >
            {children}
        </FeedEditPanel>
    );
}

type FeedEditPanelProps = Omit<FeedEditSheetFrameProps, 'isDesktop' | 'besidePanel'> & { besidePanel: boolean };

// The desktop panel, fixed at the right of the screen. It is portalled to the body: the page shell
// carries a transform, which would pin a fixed child to the shell and let it scroll away.
function FeedEditPanel({ open, title, heading, scrollRef, besidePanel, onClose, initialFocus, finalFocus, children }: FeedEditPanelProps) {
    const onOpenChange = useCallback((next: boolean) => !next && onClose(), [onClose]);

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange} modal={false} disablePointerDismissal>
            <Dialog.Portal>
                <Dialog.Popup
                    ref={scrollRef}
                    initialFocus={initialFocus}
                    finalFocus={finalFocus}
                    onKeyDown={letDragKeysThrough}
                    className={cn(
                        besidePanel ? 'right-89' : 'right-4',
                        'smd-editor fixed top-24 z-40 flex max-h-[calc(100svh-7rem)] w-72 flex-col gap-3 overflow-y-auto rounded-[15px] border border-(--smd-editor-panel-line) bg-(--smd-editor-panel) p-3 text-[12.5px] text-(--smd-editor-text) shadow-[0_12px_30px_rgba(0,0,0,0.25)] transition-[translate,opacity] duration-200 outline-none data-ending-style:translate-x-4 data-ending-style:opacity-0 data-starting-style:translate-x-4 data-starting-style:opacity-0',
                    )}
                >
                    {/* Header */}
                    <div
                        className={cn(
                            'flex items-center justify-between gap-3',
                            heading && 'sticky -top-3 z-10 -mx-3 -mt-3 -mb-2 bg-(--smd-editor-panel) px-3 pt-3 pb-2',
                        )}
                    >
                        <Dialog.Title className={heading ? 'sr-only' : 'truncate text-[14px] font-bold text-white'}>{title}</Dialog.Title>
                        {heading}
                        <Dialog.Close render={<SectionSettingsDone />} />
                    </div>

                    {/* Settings */}
                    {children}
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
