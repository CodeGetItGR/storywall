import { ProtectedImage } from '@/components/common/ProtectedImage';
import { FEED_PICTURES, type FeedPictureName } from '@/lib/site/socialFeed/pictures';

type FeedImageProps = { alt: string; className?: string; name: FeedPictureName; sizes?: string };

// One of the page's own pictures. `sizes` for the ones drawn at more than one width; the rest load at their own.
export function FeedImage({ alt, className, name, sizes }: FeedImageProps) {
    return (
        <ProtectedImage alt={alt} className={className} loading="lazy" sizes={sizes} src={`/site/socialFeed/${name}.webp`} {...FEED_PICTURES[name]} />
    );
}
