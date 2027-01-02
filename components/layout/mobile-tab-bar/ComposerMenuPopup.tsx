'use client';

import { Menu } from '@base-ui/react/menu';
import { Camera, PlusCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { PiMusicNotesPlusDuotone } from 'react-icons/pi';

import { useComposer } from '@/providers/ComposerProvider';

const composerMenuItemClassName =
    'motion-menu-item flex min-h-14 cursor-pointer items-center justify-between rounded-[1.45rem] border border-[#efc0dc] bg-background px-5 text-sm font-medium text-ink shadow-[0_6px_18px_rgba(36,31,26,0.08)] outline-none hover:-translate-y-0.5 hover:border-[#f0b47f]';

type ComposerMenuPopupProps = {
    align: 'start' | 'center' | 'end';
    // More of the open menu's layer, such as the floating button's close control.
    children?: ReactNode;
};

// The + menu: Post, Story and Song, as this member can make them. Used by the floating + and the feed's bar (KAN-320).
export function ComposerMenuPopup({ align, children }: ComposerMenuPopupProps) {
    const t = useTranslations('MobileTabBar');
    const { openPostComposer, openSongComposer, openStoryCapture, canComposePost, canComposeStory, canComposeSong } = useComposer();

    return (
        <Menu.Portal>
            <Menu.Backdrop className="motion-menu-backdrop fixed inset-0 z-45 bg-black/10 opacity-100 backdrop-blur-[2px]" />
            {children}
            <Menu.Positioner side="top" align={align} sideOffset={8} className="z-50">
                <Menu.Popup className="motion-popover flex w-46 flex-col gap-2 border-0 bg-transparent p-0 shadow-none outline-none">
                    {canComposePost && (
                        <Menu.Item onClick={openPostComposer} className={composerMenuItemClassName}>
                            {t('composeMenu.post')}
                            <Camera className="h-5 w-5 shrink-0 text-ink" aria-hidden="true" strokeWidth={1.8} />
                        </Menu.Item>
                    )}
                    {canComposeStory && (
                        <Menu.Item onClick={openStoryCapture} className={composerMenuItemClassName}>
                            {t('composeMenu.story')}
                            <PlusCircle className="h-5 w-5 shrink-0 text-ink" aria-hidden="true" strokeWidth={1.8} />
                        </Menu.Item>
                    )}
                    {canComposeSong && (
                        <Menu.Item onClick={openSongComposer} className={composerMenuItemClassName}>
                            {t('composeMenu.song')}
                            <PiMusicNotesPlusDuotone className="h-5 w-5 shrink-0 text-ink" aria-hidden="true" strokeWidth={1.8} />
                        </Menu.Item>
                    )}
                </Menu.Popup>
            </Menu.Positioner>
        </Menu.Portal>
    );
}
