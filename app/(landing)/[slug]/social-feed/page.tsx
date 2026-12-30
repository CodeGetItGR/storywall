import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';

import { SocialFeedContent } from '@/components/site/socialFeed/SocialFeedContent';
import { defaultLocale } from '@/i18n/config';
import { getProductPagePath } from '@/i18n/publicLocale';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { getProductPageMetadata } from '@/lib/site/metadata';

type PageProps = { params: Promise<{ slug: string }> };

// Only /el/social-feed exists; the English page is /social-feed. The segment is [slug] because it also serves
// English occasion pages (see ../page.tsx). 404s on production until launch.
export function generateStaticParams() {
    return [{ slug: 'el' }];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    return (await params).slug === 'el' ? getProductPageMetadata('socialFeed', 'el') : {};
}

export default async function Page({ params }: PageProps) {
    const { slug } = await params;
    if (!showsNewLanding()) notFound();
    // Both languages share this slug, so `/en/social-feed` lands here: send it to `/social-feed`.
    if (slug === defaultLocale) permanentRedirect(getProductPagePath('socialFeed', defaultLocale));
    if (slug !== 'el') notFound();
    return <SocialFeedContent locale="el" />;
}
