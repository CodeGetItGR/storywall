import { useMemo } from 'react';

import { usePhotoTone } from '@/hooks/usePhotoTextTint';
import { type PhotoTone, spanTones } from '@/lib/invitation/photoContrast';
import type { MediaResolver, SlotTones, ThemeSlot } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

type StoredLook = { theme: ThemeDesign; slotTones: SlotTones | null };

// One background as the admin holds it: a stored picture is as light as the server says, a new one as light as its file
// was when it was uploaded (useThemeAssets). Where only one of the two is new, text has to read on both.
function useHeldTone({ theme, slotTones }: StoredLook, held: ThemeDesign, media: MediaResolver, slot: ThemeSlot): PhotoTone | null {
    const { desktop: storedDesktop, mobile: storedMobile } = theme.backgrounds[slot];
    const { desktop, mobile } = held.backgrounds[slot];
    const isStored = (id: string) => id === storedDesktop?.mediaId || id === storedMobile?.mediaId;
    const newUrl = (image: typeof desktop) => (image && !isStored(image.mediaId) ? media(image.mediaId) : undefined);
    const newDesktop = usePhotoTone(newUrl(desktop));
    const newMobile = usePhotoTone(newUrl(mobile));
    const toneOf = (image: typeof desktop, uploaded: PhotoTone | null | undefined) =>
        image && (isStored(image.mediaId) ? slotTones?.[slot] : uploaded);
    const [wide, narrow] = [toneOf(desktop, newDesktop), toneOf(mobile, newMobile)];
    return useMemo(() => (wide === narrow ? wide : spanTones(wide, narrow)) ?? null, [wide, narrow]);
}

// How light the backgrounds edit mode shows are. An admin's theme editor can hold pictures that aren't saved yet, which
// the server hasn't measured and the browser can't read back from the storage host.
export function useHeldSlotTones(stored: StoredLook, held: ThemeDesign, media: MediaResolver): SlotTones {
    const top = useHeldTone(stored, held, media, 'top');
    const content = useHeldTone(stored, held, media, 'content');
    const extra = useHeldTone(stored, held, media, 'extra');
    return useMemo(() => ({ top, content, extra }), [top, content, extra]);
}
