import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';

import { DesignProofPage } from '@/components/designs/proof/DesignProofPage';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';

export const metadata: Metadata = { robots: { index: false, follow: false } };

type ProofPageProps = { searchParams: Promise<{ edit?: string; lang?: string }> };

// Not on the production site: the circus's troupe on a real phone, before the rest of the designs are built.
// ?edit=1 opens it as the host edits it, ?lang=en in English.
export default async function DesignProofRoute({ searchParams }: ProofPageProps) {
    if (!showsSaveMyDate()) notFound();
    const { edit, lang: asked } = await searchParams;
    const lang = asked === 'en' ? 'en' : 'el';
    // The app's own words in the page's language, whatever the browser asks for.
    return (
        <NextIntlClientProvider locale={lang} messages={await getMessages({ locale: lang })}>
            <DesignProofPage editing={edit === '1'} lang={lang} />
        </NextIntlClientProvider>
    );
}
