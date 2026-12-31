import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { InvitationRenderer } from '@/components/saveMyDate/invitation/InvitationRenderer';
import { fetchUploadedFonts } from '@/lib/invitation/serverUploadedFonts';
import { previewThemeSlug } from '@/lib/invitation/themePreview';
import { routes } from '@/lib/routes';
import { PREVIEW_THEME, previewDateOptions, previewDocument, previewMedia } from '@/lib/saveMyDatePreview';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('SaveMyDatePreview');
    return { title: t('metaTitle'), robots: { index: false, follow: false } };
}

type PreviewParams = { date?: string | string[]; lang?: string | string[]; theme?: string | string[] };
type PreviewPageProps = { searchParams: Promise<PreviewParams> };

// Staging only, drawn by the shared renderer: a made-up sample whose date layout and language
// ?date=<layout>&lang=en pick. A link with ?theme=<slug> opens that theme's live demo.
export default async function SaveMyDatePreviewPage({ searchParams }: PreviewPageProps) {
    if (!showsSaveMyDate()) notFound();
    const params = await searchParams;
    const slug = previewThemeSlug(params);
    if (slug === null) notFound();
    if (slug) redirect(routes.saveMyDateDemo(slug));
    const { style, lang } = previewDateOptions(params);

    return (
        <InvitationRenderer
            document={previewDocument(style, lang)}
            theme={PREVIEW_THEME}
            media={previewMedia}
            uploadedFonts={await fetchUploadedFonts()}
        />
    );
}
