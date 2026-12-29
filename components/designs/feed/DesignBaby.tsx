import { DesignSection } from '@/components/designs/DesignSection';
import type { SavedDrawing } from '@/components/designs/feed/feedDrawing';
import { photoPlace } from '@/lib/designs/photoPlace';
import { babyValues } from '@/lib/designs/values/baby';

// The baby: a name, a few words and a photo.
export function DesignBaby({ section, base, words, ctx }: SavedDrawing<'baby'>) {
    const { babyName, babyPhoto } = section.data;
    const photo = photoPlace(ctx, { photo: babyPhoto, alt: babyName.trim() || ctx.labels.photoAlt, sectionId: section.id, path: 'babyPhoto' });
    return <DesignSection {...base} values={babyValues(section, words, base.lang, photo)} />;
}
