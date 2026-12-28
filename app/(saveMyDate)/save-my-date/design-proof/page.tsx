import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { preload } from 'react-dom';

import { DesignProofPage } from '@/components/designs/proof/DesignProofPage';
import { keptDesign } from '@/components/designs/proof/keptDesign';
import { GUEST_MESSAGES } from '@/components/designs/proof/proofWords';
import { pickNamespaces } from '@/i18n/publicMessages';
import { showsSaveMyDate } from '@/lib/saveMyDateRelease';

export const metadata: Metadata = { robots: { index: false, follow: false } };

type ProofPageProps = { searchParams: Promise<{ edit?: string; lang?: string }> };

// Not on the production site: the circus's troupe on a real phone, before the rest of the designs are built.
// ?edit=1 opens it as the host edits it, ?lang=en in English.
export default async function DesignProofRoute({ searchParams }: ProofPageProps) {
    if (!showsSaveMyDate()) notFound();
    const { edit, lang: asked } = await searchParams;
    const lang = asked === 'en' ? 'en' : 'el';
    const editing = edit === '1';
    // The app's own words in the page's language, whatever the browser asks for. A guest gets the few that the page has.
    const messages = await getMessages({ locale: lang });
    // In development the page compiles the design, so a change to the designer's files shows after a reload.
    const kept = process.env.NODE_ENV === 'production' ? keptDesign : null;
    // The first thing a guest sees, on its way before the scripts that draw it.
    if (kept && !editing)
        for (const picture of Object.values(kept.pack?.opening?.pictures ?? {})) preload(kept.urls[picture], { as: 'image', fetchPriority: 'high' });
    return (
        <NextIntlClientProvider locale={lang} messages={editing ? messages : pickNamespaces(messages, GUEST_MESSAGES)}>
            <DesignProofPage editing={editing} lang={lang} kept={kept} />
        </NextIntlClientProvider>
    );
}
