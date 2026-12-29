import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { photoPlace } from '@/lib/designs/photoPlace';
import { ownTexts } from '@/lib/designs/values/words';

// One photo of the event, which shows the part the host chose.
export function DesignPhoto({ section, base, words, ctx }: SavedDrawing<'photo'>) {
    const { photo, imageY } = section.data;
    const place = photoPlace(ctx, { photo, imageY, alt: ctx.labels.eventPhotoAlt, sectionId: section.id, path: 'photo' });
    return <DesignSection {...base} values={{ texts: ownTexts(words, base.lang, section), photo: place, items: [] }} />;
}
