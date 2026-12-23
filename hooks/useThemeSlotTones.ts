import { useMemo } from 'react';

import { usePhotoTone } from '@/hooks/usePhotoTextTint';
import type { PhotoTone } from '@/lib/invitation/photoContrast';
import type { MediaResolver, ThemeLook, ThemeSlot } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

// The picture measured for a theme background. The phone's one: the feed is rarely wide enough for the other, and both
// are the same picture in two shapes.
function slotPhoto(theme: ThemeDesign, media: MediaResolver, slot: ThemeSlot): string | undefined {
    const { mobile, desktop } = theme.backgrounds[slot];
    const image = mobile ?? desktop;
    return image && media(image.mediaId);
}

// How light the theme's three pictures are, for text that reads on them (sectionTextCtx in lib/invitation/render.ts).
// page: the content picture's tone from the server, used until the browser has measured it.
export function useThemeSlotTones(
    theme: ThemeDesign,
    media: MediaResolver,
    enabled: boolean,
    page: PhotoTone | null | undefined,
): Pick<ThemeLook, 'slotTone' | 'measuring'> {
    const photo = (slot: ThemeSlot) => (enabled ? slotPhoto(theme, media, slot) : undefined);
    const photos = { top: photo('top'), content: photo('content'), extra: photo('extra') };
    const top = usePhotoTone(photos.top);
    const content = usePhotoTone(photos.content);
    const extra = usePhotoTone(photos.extra);
    const waits = (url: string | undefined, tone: PhotoTone | null | undefined) => url !== undefined && tone === undefined;
    const measuring = waits(photos.top, top) || waits(photos.content, content) || waits(photos.extra, extra);
    return useMemo(() => ({ slotTone: { top, content: content ?? page, extra }, measuring }), [top, content, extra, page, measuring]);
}
