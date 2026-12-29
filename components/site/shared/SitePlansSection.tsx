import { SiteBrowserPlans } from '@/components/site/shared/SiteBrowserPlans';
import { SitePlans } from '@/components/site/shared/SitePlans';
import type { Locale } from '@/i18n/config';
import { loadSiteConfig } from '@/lib/site/loadSiteConfig';
import { sitePrices } from '@/lib/site/prices';

// The plans at the server's prices. When the server couldn't read them, the browser asks again.
export async function SitePlansSection({ locale, size }: { locale: Locale; size: 'home' | 'product' }) {
    const config = await loadSiteConfig();
    return config ? <SitePlans prices={sitePrices(config, locale)} size={size} /> : <SiteBrowserPlans size={size} />;
}
