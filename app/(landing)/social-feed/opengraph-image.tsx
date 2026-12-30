import { OG_IMAGE_SIZE } from '@/lib/seo';
import { siteProductOgImage } from '@/lib/site/ogImage';

// The page's h1, as in the picture.
export const alt = 'StoryWall Social Feed A private feed for your event';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export default function OpenGraphImage() {
    return siteProductOgImage('socialFeed', 'en');
}
