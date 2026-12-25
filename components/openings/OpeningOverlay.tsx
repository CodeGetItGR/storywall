'use client';

import '@/components/openings/openings.css';

import { Dialog } from '@base-ui/react/dialog';
import { useTranslations } from 'next-intl';

import { INVITATION_FONT_CLASSES } from '@/components/saveMyDate/invitation/invitationFonts';
import type { ShownOpening } from '@/hooks/useInvitationOpening';
import { useOpeningOverlay } from '@/hooks/useOpeningOverlay';
import type { OpeningWords } from '@/lib/openings/opening';
import { cn } from '@/lib/utils';

type OpeningOverlayProps = {
    opening: ShownOpening;
    words: OpeningWords;
    lang: string;
    // The theme's uploaded fonts (FeedTopView).
    fontFaces: string;
    // Neither in the host's preview, which waits for nothing and remembers nothing.
    onUp?: () => void;
    onSeen?: () => void;
    onEnd: () => void;
};

// An opening over the whole screen. A modal dialog, so the page behind it can't be reached or scrolled; it is portalled
// to the body because the page shell carries a transform.
export function OpeningOverlay({ opening, words, lang, fontFaces, onUp, onSeen, onEnd }: OpeningOverlayProps) {
    const t = useTranslations('InvitationOpening');
    const { id, Component, look } = opening;
    const { attachRoot, tapRef, size, tap, closed, keys, onKeyDown, open, skip, onOpenChange, end } = useOpeningOverlay({ onUp, onSeen, onEnd });

    return (
        <Dialog.Root open onOpenChange={onOpenChange} disablePointerDismissal>
            <Dialog.Portal>
                <Dialog.Popup
                    ref={attachRoot}
                    aria-label={words.title}
                    initialFocus={tapRef}
                    finalFocus={false}
                    data-keys={keys ? '' : undefined}
                    onKeyDown={onKeyDown}
                    className={cn(
                        'opening-root fixed inset-0 z-70 touch-manipulation overflow-hidden outline-none select-none',
                        INVITATION_FONT_CLASSES,
                    )}
                >
                    {/* Uploaded fonts: built only from validated names and urls, so safe to inline */}
                    {fontFaces && <style>{fontFaces}</style>}

                    {/* The opening */}
                    {/* At the size its numbers come from: a screen that grows while it moves shows the invitation in the rest */}
                    <div role="img" aria-label={t(`names.${id}`)} lang={lang} className="absolute top-0 left-0" style={size}>
                        <Component {...words} look={look} size={size} hint={t('hint')} tap={tap} onEnd={end} />
                    </div>

                    {/* Tap anywhere */}
                    <button
                        ref={tapRef}
                        type="button"
                        data-opening-tap=""
                        aria-label={t('open')}
                        onClick={open}
                        className="absolute inset-0 cursor-pointer outline-none"
                    />

                    {/* Skip: once it is opening or leaving, it fades out and can't be reached or read out */}
                    <button
                        type="button"
                        onClick={skip}
                        className={cn(
                            'absolute top-[calc(0.625rem+env(safe-area-inset-top))] right-2.5 min-h-11 rounded-full px-3.5 text-[15px] underline underline-offset-4 transition-[opacity,visibility] duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2',
                            !closed && 'pointer-events-none opacity-0',
                        )}
                        style={{ background: look.paper, color: look.ink, outlineColor: look.ink, visibility: closed ? undefined : 'hidden' }}
                    >
                        {t('skip')}
                    </button>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
