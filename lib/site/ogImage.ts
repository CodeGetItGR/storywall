import type { Locale } from '@/i18n/config';
import type { ProductPage } from '@/i18n/publicLocale';
import { showsNewLanding } from '@/lib/newLandingRelease';
import { occasionOgImage } from '@/lib/og/ogImages';
import { getSiteHeading } from '@/lib/site/metadata';

// A product page's share picture: its h1 on the brand canvas, as the occasion pages have.
export async function siteProductOgImage(page: ProductPage, locale: Locale): Promise<Response> {
    if (!showsNewLanding()) return new Response(null, { status: 404 });
    return occasionOgImage(await getSiteHeading(page, locale));
}
