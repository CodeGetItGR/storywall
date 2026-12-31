import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { NO_INDEX } from '@/lib/seo';
import { showsTryDesign } from '@/lib/tryDesignRelease';

import TryDesignPage from './PageClient';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('InvitationEditor');
    return { title: t('metaTitle'), robots: NO_INDEX };
}

// The screen is here and not in the pages: /try becomes /try/{id} with the first save, and only what the two share stays
// mounted through the refresh that a sign-in brings. The pages only prefetch for it.
export default function TryDesignLayout({ children }: { children: ReactNode }) {
    if (!showsTryDesign()) notFound();

    return (
        // The page's own scroll area, as the signed-in pages' (AppShell): the document itself never scrolls.
        <main className="h-full overflow-y-auto overscroll-contain">
            {children}
            <TryDesignPage />
        </main>
    );
}
