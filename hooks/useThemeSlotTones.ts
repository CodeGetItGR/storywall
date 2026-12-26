import { useMemo } from 'react';

import { useMediaQuery } from '@/hooks/useMediaQuery';
import { usePhotoTone } from '@/hooks/usePhotoTextTint';
import { MOBILE_BACKGROUND_MAX_WIDTH, type PhotoTone, spanTones } from '@/lib/invitation/photoContrast';
import type { MediaResolver, SlotTones, ThemeLook, ThemeSlot } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

// Below this no invitation is wide enough for the theme's desktop pictures.
const WIDE_SCREEN = `(min-width: ${MOBILE_BACKGROUND_MAX_WIDTH + 1}px)`;

// A theme background's measured pictures. A phone only ever shows, and loads, the narrow one; on a wider screen the
// invitation's own width picks (invitation.css), so the text has to read on both.
function useSlotTone(theme: ThemeDesign, media: MediaResolver, slot: ThemeSlot, enabled: boolean, wide: boolean) {
    const { mobile, desktop } = theme.backgrounds[slot];
    const url = (image: typeof mobile) => (enabled && image ? media(image.mediaId) : undefined);
    const narrowUrl = url(mobile ?? desktop);
    const wideUrl = wide ? url(desktop ?? mobile) : undefined;
    const narrow = usePhotoTone(narrowUrl);
    const other = usePhotoTone(wideUrl);
    const waits = (narrowUrl !== undefined && narrow === undefined) || (wideUrl !== undefined && other === undefined);
    return { tone: useMemo(() => spanTones(narrow, wideUrl === undefined ? narrow : other), [narrow, other, wideUrl]), waits };
}

// How light the theme's three pictures are, for text that reads on them (sectionTextCtx in lib/invitation/render.ts).
// From the server, so text is right at once: on the site the browser can't read the storage host's pictures. A picture
// the server has no tone for yet is measured here, where that works.
// page: the content picture's tone, from a backend that doesn't send the three (slots) yet.
export function useThemeSlotTones(
    theme: ThemeDesign,
    media: MediaResolver,
    enabled: boolean,
    page: PhotoTone | null | undefined,
    slots: SlotTones | null | undefined,
): Pick<ThemeLook, 'slotTone' | 'measuring'> {
    const wide = useMediaQuery(WIDE_SCREEN);
    const known = { top: slots?.top, content: slots?.content ?? page, extra: slots?.extra };
    const top = useSlotTone(theme, media, 'top', enabled && !known.top, wide);
    const content = useSlotTone(theme, media, 'content', enabled && !known.content, wide);
    const extra = useSlotTone(theme, media, 'extra', enabled && !known.extra, wide);
    const measuring = top.waits || content.waits || extra.waits;
    const tones = { top: known.top ?? top.tone, content: known.content ?? content.tone, extra: known.extra ?? extra.tone };
    return useMemo(
        () => ({ slotTone: { top: tones.top, content: tones.content, extra: tones.extra }, measuring }),
        [tones.top, tones.content, tones.extra, measuring],
    );
}
