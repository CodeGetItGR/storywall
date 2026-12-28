import type { DesignWords } from '@/lib/designs/format';
import type { DesignedSection, DesignValues } from '@/lib/designs/values/types';
import { ownTexts } from '@/lib/designs/values/words';
import { GALLERY_MAX_PHOTOS } from '@/lib/invitation/photoSlots';

type AlbumPhoto = { id: string; url: string; alt: string };

// The host's photos, as many as a gallery holds, and the design's own words.
export function photosValues(
    photos: readonly AlbumPhoto[],
    words: Record<string, DesignWords>,
    lang: 'el' | 'en',
    section?: DesignedSection,
): DesignValues {
    const items = photos.slice(0, GALLERY_MAX_PHOTOS).map(({ id, url, alt }) => ({ id, texts: {}, photo: { url, alt } }));
    return { texts: ownTexts(words, lang, section), items };
}
