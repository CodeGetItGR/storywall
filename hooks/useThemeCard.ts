'use client';

import { useCallback, useState } from 'react';

import type { InvitationEditorStore } from '@/lib/invitation/editorStore';
import type { ImageUploader, UploadedImage } from '@/lib/invitation/editorUploads';
import { holdCard, type ThemeCard } from '@/lib/themeEditorSave';

type ThemeCardOptions = {
    store: InvitationEditorStore;
    card: ThemeCard;
    uploadImage: ImageUploader;
    // Makes a new upload show before the theme is saved.
    remember: (image: UploadedImage) => void;
};

// The theme's card in the hosts' picker, in the one theme editor: its image and colour, held until Save. Each change is
// an undo step; mixing a colour is one.
export function useThemeCard({ store, card, uploadImage, remember }: ThemeCardOptions) {
    const [isBusy, setBusy] = useState(false);
    const [hasFailed, setFailed] = useState(false);

    const setImage = useCallback(
        async (file: File | null) => {
            setFailed(false);
            if (!file) {
                store.getState().editHeld(holdCard({ imageId: null }, card));
                return;
            }
            setBusy(true);
            try {
                const image = await uploadImage(file);
                remember(image);
                store.getState().editHeld(holdCard({ imageId: image.mediaId }, card));
            } catch {
                setFailed(true);
            } finally {
                setBusy(false);
            }
        },
        [card, remember, store, uploadImage],
    );
    const setColor = useCallback((color: string) => store.getState().editHeld(holdCard({ color }, card), 'theme.card.color'), [card, store]);
    // Back to the catalogue's own colour.
    const resetColor = useCallback(() => store.getState().editHeld(holdCard({ color: null }, card)), [card, store]);

    return { card, isBusy, hasFailed, setImage, setColor, resetColor };
}

export type ThemeCardEdit = ReturnType<typeof useThemeCard>;
