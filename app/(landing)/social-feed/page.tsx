import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SocialFeedContent } from '@/components/site/socialFeed/SocialFeedContent';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { getProductPageMetadata } from '@/lib/site/metadata';

// Public, indexable. The proxy pins this URL to English. 404s on production until launch.
export function generateMetadata(): Promise<Metadata> {
    return getProductPageMetadata('socialFeed', 'en');
}

export default function Page() {
    if (!showsNewLanding()) notFound();
    return <SocialFeedContent locale="en" />;
}
