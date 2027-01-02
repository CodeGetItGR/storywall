'use client';

import { useCallback } from 'react';

import type { FeedEditSession } from '@/hooks/useFeedEditSession';
import { useThemeAssets } from '@/hooks/useThemeAssets';
import { useThemeCard } from '@/hooks/useThemeCard';
import { useThemeStyle } from '@/hooks/useThemeStyle';
import type { ImageUploader, UploadedImage } from '@/lib/invitation/editorUploads';
import type { PhotoFrameElement } from '@/lib/invitation/photoFrame';
import type { MediaResolver } from '@/lib/invitation/render';
import { type ArtSlot, setArtScale } from '@/lib/invitation/themeAssets';
import type { InvitationFontDto } from '@/lib/invitation/uploadedFonts';
import type { ThemeEdits } from '@/lib/themeEditorSave';

export type ThemeDesignOptions = {
    session: Pick<FeedEditSession, 'store' | 'document' | 'theme'>;
    content: ThemeEdits;
    eventType: string;
    media: MediaResolver;
    uploadImage: ImageUploader;
    // Makes a new upload show before the theme is saved.
    remember: (image: Pick<UploadedImage, 'mediaId' | 'url'>) => void;
    fonts?: InvitationFontDto[];
};

// The save works out which files nothing uses any more (useThemeFeedEditSource).
function noop() {}

// What the design panel of the one theme editor shows and does: the theme's style, images and card, over edit mode's
// own store, so the sections and the design share one undo history and one Save.
export function useThemeDesign({ session, content, eventType, media, uploadImage, remember, fonts }: ThemeDesignOptions) {
    const { store, document, theme: design } = session;
    const style = useThemeStyle({ store, design, document, eventType, uploadedFonts: fonts });
    const addUploaded = useCallback((mediaId: string, url: string) => remember({ mediaId, url }), [remember]);
    const assets = useThemeAssets({ store, design, share: content.share, uploadImage, addUploaded, markRemoved: noop });
    const card = useThemeCard({ store, card: content.card, uploadImage, remember });
    const resizeArt = useCallback(
        (slot: ArtSlot, scale: number) => store.getState().editTheme((theme) => setArtScale(theme, slot, scale), `theme.art.${slot}.scale`),
        [store],
    );
    // The frame the cover shows, one of the theme's.
    const coverFrame =
        document.sections
            .find((section) => section.type === 'feedCover')
            ?.elements.find((element): element is PhotoFrameElement => element.kind === 'photoFrame') ?? null;

    return { design, style, assets, share: content.share, card, media, resizeArt, coverFrame, edit: store.getState().edit };
}

export type ThemeDesignEdit = ReturnType<typeof useThemeDesign>;
