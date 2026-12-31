import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';

import type { Locale } from '@/i18n/config';
import { routes } from '@/lib/routes';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';
import { NO_INDEX } from '@/lib/seo';
import { showsTryDesign } from '@/lib/tryDesignRelease';

import StartInvitationDraftPage from './PageClient';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('InvitationEditor');
    return { title: t('metaTitle'), robots: NO_INDEX };
}

type PageProps = { searchParams: Promise<{ theme?: string | string[] }> };

// ?theme=<slug>, an old link: the design now opens in the event's own editor. While that is hidden it starts a draft here.
export default async function Page({ searchParams }: PageProps) {
    if (!showsSaveMyDate()) notFound();
    const { theme } = await searchParams;
    if (typeof theme !== 'string' || !theme) notFound();

    if (showsTryDesign()) redirect(routes.tryDesign(theme, (await getLocale()) as Locale));

    return <StartInvitationDraftPage themeSlug={theme} />;
}
