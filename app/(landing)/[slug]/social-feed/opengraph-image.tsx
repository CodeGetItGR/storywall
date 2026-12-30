import { OG_IMAGE_SIZE } from '@/lib/seo';
import { siteProductOgImage } from '@/lib/site/ogImage';

// The page's h1, as in the picture.
export const alt = 'StoryWall Social Feed Ο ιδιωτικός τοίχος της εκδήλωσής σου';
export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

// Only the Greek page lives here; any other slug has no image.
export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
    if ((await params).slug !== 'el') return new Response(null, { status: 404 });
    return siteProductOgImage('socialFeed', 'el');
}
