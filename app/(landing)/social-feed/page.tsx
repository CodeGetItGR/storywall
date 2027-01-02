import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SocialFeedContent } from '@/components/site/socialFeed/SocialFeedContent';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { requestedEventType, type SitePageSearchParams } from '@/lib/site/eventType';
import { getProductPageMetadata } from '@/lib/site/metadata';

// Public, indexable. The proxy pins this URL to English. 404s on production until launch.
export function generateMetadata(): Promise<Metadata> {
    return getProductPageMetadata('socialFeed', 'en');
}

export default async function Page({ searchParams }: { searchParams: SitePageSearchParams }) {
    if (!showsNewLanding()) notFound();
    return <SocialFeedContent eventType={await requestedEventType(searchParams)} locale="en" />;
}
