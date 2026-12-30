import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { QrContent } from '@/components/site/qr/QrContent';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { getProductPageMetadata } from '@/lib/site/metadata';

type PageProps = { params: Promise<{ slug: string }> };

// Only /el/qr-photo-upload exists; the English page is /qr-photo-sharing. The segment is [slug] because it also serves
// English occasion pages (see ../page.tsx). 404s on production until launch.
export function generateStaticParams() {
    return [{ slug: 'el' }];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    return (await params).slug === 'el' ? getProductPageMetadata('qr', 'el') : {};
}

export default async function Page({ params }: PageProps) {
    if ((await params).slug !== 'el' || !showsNewLanding()) notFound();
    return <QrContent locale="el" />;
}
