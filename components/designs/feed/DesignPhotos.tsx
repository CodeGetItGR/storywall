import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import { photosValues } from '@/lib/designs/values/photos';
import { galleryImages } from '@/lib/invitation/gallery';

// The hosts' photos in a row, with buttons for whoever has no finger to pull it with. While there are none, the host gets
// the app's own gallery, which takes the first ones.
export function DesignPhotos({ section, base, words, app, ctx, isEditing, plain }: FeedDrawing<'gallery'>) {
    const photos = galleryImages(section.data, ctx).map(({ src, alt }, index) => ({ id: String(index), url: src, alt }));
    if (!photos.length) return isEditing ? plain : null;
    const buttons = () => <ScrollButtons previous={app.previous} next={app.next} />;
    return <DesignSection {...base} values={photosValues(photos, words, base.lang, section)} parts={{ 'scroll-buttons': buttons }} />;
}
