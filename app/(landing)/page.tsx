import type { Metadata } from 'next';

import { LandingPage } from '@/components/landing/LandingPage';
import { HomeContent } from '@/components/site/home/HomeContent';
import { defaultLocale } from '@/i18n/config';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { getSiteHomeMetadata } from '@/lib/site/metadata';

export function generateMetadata(): Promise<Metadata> {
    return getSiteHomeMetadata(defaultLocale);
}

export default function Page() {
    return showsNewLanding() ? <HomeContent locale={defaultLocale} /> : <LandingPage />;
}
