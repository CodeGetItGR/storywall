import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { fetchPublicTheme } from '@/lib/invitation/serverThemeCatalogue';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';
import { nextSampleStart } from '@/lib/themeFeed';

import ThemeDemoPage from './PageClient';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('SaveMyDatePreview');
    return { title: t('metaTitle'), robots: { index: false, follow: false } };
}

type PageProps = { params: Promise<{ slug: string }> };

// A design's live demo: the invitation a host who picks it gets today, as guests see it.
export default async function Page({ params }: PageProps) {
    if (!showsSaveMyDate()) notFound();
    const theme = await fetchPublicTheme((await params).slug);
    if (!theme) notFound();

    return <ThemeDemoPage theme={theme} startAt={nextSampleStart()} />;
}
