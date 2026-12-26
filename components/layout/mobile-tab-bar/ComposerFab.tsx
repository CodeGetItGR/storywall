'use client';

import { Menu } from '@base-ui/react/menu';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type CSSProperties, useEffect, useState } from 'react';

import { ComposerMenuPopup } from '@/components/layout/mobile-tab-bar/ComposerMenuPopup';
import { usePinchZoomBox } from '@/hooks/usePinchZoomBox';
import { cn } from '@/lib/utils';
import { useMobileChrome } from '@/providers/MobileChromeProvider';

// On md+ there's no tab bar to tuck behind, and the button is anchored to the
// feed column's right edge (viewport width minus the 80px nav rail and 300px
// right context panel, halved, never closer than the panel's edge) instead of the raw viewport corner. z-46 sits
// above the tab bar (z-40) and the compose backdrop (z-45) but under every
// modal (z-50). The layer carries that z-index and keeps the button at its
// normal size during a pinch zoom (see usePinchZoomBox).
const composerFabLayerClassName = 'pointer-events-none fixed inset-0 z-46';

const composerFabClassName =
    'motion-fab group pointer-events-auto absolute right-4 bottom-20 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-brand shadow-md will-change-transform max-md:translate-y-[var(--composer-lower-y)] md:right-[max(19.75rem,calc(50vw-210px))] md:bottom-6';

interface ComposerFabProps {
    // Animates the button out (and keeps its menu closed) while an overlay is open.
    hidden: boolean;
}

export function ComposerFab({ hidden }: ComposerFabProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [lowered, setLowered] = useState(false);
    const t = useTranslations('MobileTabBar');
    const { isMobileTabBarHidden } = useMobileChrome();
    const pinchZoomBox = usePinchZoomBox();

    // The button stays mounted while hidden so it can animate out, so its menu
    // has to be closed explicitly rather than by unmounting.
    if (hidden && menuOpen) setMenuOpen(false);

    useEffect(() => {
        const timeoutId = window.setTimeout(
            () => {
                setLowered(isMobileTabBarHidden);
            },
            isMobileTabBarHidden ? 100 : 0,
        );

        return () => window.clearTimeout(timeoutId);
    }, [isMobileTabBarHidden]);

    function handleMenuClose() {
        setMenuOpen(false);
    }

    const buttonStyle = { '--composer-lower-y': lowered ? '4rem' : '0rem' } as CSSProperties;

    return (
        <Menu.Root open={menuOpen} onOpenChange={setMenuOpen}>
            {/* Compose */}
            <div className={composerFabLayerClassName} style={pinchZoomBox}>
                <Menu.Trigger
                    aria-label={t('compose')}
                    inert={hidden}
                    data-hidden={hidden || undefined}
                    className={cn(composerFabClassName, menuOpen && 'invisible')}
                    style={buttonStyle}
                >
                    <span className="flex h-full w-full items-center justify-center transition-transform duration-150 ease-out group-hover:scale-105 group-active:scale-95">
                        <Plus
                            className="h-6 w-6 text-white transition-transform duration-200 ease-out group-data-popup-open:rotate-45"
                            strokeWidth={2.5}
                        />
                    </span>
                </Menu.Trigger>
            </div>
            <ComposerMenuPopup align="end">
                {/* Compose close control */}
                <div className={composerFabLayerClassName} style={pinchZoomBox}>
                    <button type="button" aria-label={t('compose')} onClick={handleMenuClose} className={composerFabClassName} style={buttonStyle}>
                        <span className="flex h-full w-full items-center justify-center transition-transform duration-150 ease-out group-hover:scale-105 group-active:scale-95">
                            <Plus className="h-6 w-6 rotate-45 text-white" strokeWidth={2.5} />
                        </span>
                    </button>
                </div>
            </ComposerMenuPopup>
        </Menu.Root>
    );
}
