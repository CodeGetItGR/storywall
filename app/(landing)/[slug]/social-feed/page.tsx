import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import { SocialFeedContent } from '@/components/site/socialFeed/SocialFeedContent';
import { defaultLocale } from '@/i18n/config';
import { getProductPagePath } from '@/i18n/publicLocale';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { requestedEventType, type SitePageSearchParams } from '@/lib/site/eventType';
import { getProductPageMetadata } from '@/lib/site/metadata';

type PageProps = { params: Promise<{ slug: string }>; searchParams: SitePageSearchParams };

// Only /el/social-feed exists; the English page is /social-feed. The segment is [slug] because it also serves
// English occasion pages (see ../page.tsx). 404s on production until launch.
export function generateStaticParams() {
    return [{ slug: 'el' }];
}

export async function generateMetadata({ params }: Pick<PageProps, 'params'>): Promise<Metadata> {
    return (await params).slug === 'el' ? getProductPageMetadata('socialFeed', 'el') : {};
}

export default async function Page({ params, searchParams }: PageProps) {
    const { slug } = await params;
    if (!showsNewLanding()) notFound();
    // Both languages share this slug, so `/en/social-feed` lands here: send it to `/social-feed`.
    if (slug === defaultLocale) permanentRedirect(getProductPagePath('socialFeed', defaultLocale));
    if (slug !== 'el') notFound();
    return <SocialFeedContent eventType={await requestedEventType(searchParams)} locale="el" />;
}
