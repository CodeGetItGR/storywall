import { redirect } from 'next/navigation';

import { routes } from '@/lib/routes';

type PageProps = { params: Promise<{ themeId: string }> };

// The older one-page theme editor's address: the one theme editor took its place.
export default async function Page({ params }: PageProps) {
    const { themeId } = await params;
    redirect(routes.saveMyDateAdmin.themeFeed(themeId));
}
