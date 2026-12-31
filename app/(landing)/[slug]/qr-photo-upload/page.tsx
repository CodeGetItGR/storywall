import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { QrContent } from '@/components/site/qr/QrContent';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { requestedEventType, type SitePageSearchParams } from '@/lib/site/eventType';
import { getProductPageMetadata } from '@/lib/site/metadata';

type PageProps = { params: Promise<{ slug: string }>; searchParams: SitePageSearchParams };

// Only /el/qr-photo-upload exists; the English page is /qr-photo-sharing. The segment is [slug] because it also serves
// English occasion pages (see ../page.tsx). 404s on production until launch.
export function generateStaticParams() {
    return [{ slug: 'el' }];
}

export async function generateMetadata({ params }: Pick<PageProps, 'params'>): Promise<Metadata> {
    return (await params).slug === 'el' ? getProductPageMetadata('qr', 'el') : {};
}

export default async function Page({ params, searchParams }: PageProps) {
    if ((await params).slug !== 'el' || !showsNewLanding()) notFound();
    return <QrContent eventType={await requestedEventType(searchParams)} locale="el" />;
}
