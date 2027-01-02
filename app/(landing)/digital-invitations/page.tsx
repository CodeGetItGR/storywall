import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { InvitationContent } from '@/components/site/invitation/InvitationContent';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { requestedEventType, type SitePageSearchParams } from '@/lib/site/eventType';
import { getProductPageMetadata } from '@/lib/site/metadata';

// Public, indexable. The proxy pins this URL to English. 404s on production until launch.
export function generateMetadata(): Promise<Metadata> {
    return getProductPageMetadata('invitation', 'en');
}

export default async function Page({ searchParams }: { searchParams: SitePageSearchParams }) {
    if (!showsNewLanding()) notFound();
    return <InvitationContent eventType={await requestedEventType(searchParams)} locale="en" />;
}
