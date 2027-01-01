import type { Metadata } from 'next';

import { LandingPage } from '@/components/landing/LandingPage';
import { HomeContent } from '@/components/site/home/HomeContent';
import { defaultLocale } from '@/i18n/config';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { requestedEventType, type SitePageSearchParams } from '@/lib/site/eventType';
import { getSiteHomeMetadata } from '@/lib/site/metadata';

export function generateMetadata(): Promise<Metadata> {
    return getSiteHomeMetadata(defaultLocale);
}

export default async function Page({ searchParams }: { searchParams: SitePageSearchParams }) {
    if (!showsNewLanding()) return <LandingPage />;
    return <HomeContent eventType={await requestedEventType(searchParams)} locale={defaultLocale} />;
}
