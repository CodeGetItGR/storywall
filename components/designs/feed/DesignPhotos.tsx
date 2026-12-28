import { DesignSection } from '@/components/designs/DesignSection';
import type { FeedDrawing } from '@/components/designs/feed/feedDrawing';
import { ScrollButtons } from '@/components/designs/parts/ScrollButtons';
import { photosValues } from '@/lib/designs/values/photos';
import { galleryImages } from '@/lib/invitation/gallery';

// The hosts' photos in a row, with buttons for whoever has no finger to pull it with.
export function DesignPhotos({ section, base, words, app, ctx }: FeedDrawing<'gallery'>) {
    const photos = galleryImages(section.data, ctx).map(({ src, alt }, index) => ({ id: String(index), url: src, alt }));
    if (!photos.length) return null;
    const buttons = () => <ScrollButtons previous={app.previous} next={app.next} />;
    return <DesignSection {...base} values={photosValues(photos, words, base.lang, section)} parts={{ 'scroll-buttons': buttons }} />;
}
