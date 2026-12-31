import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale, useTranslations } from 'next-intl';

import { withAppContext } from '@/.storybook/appContext';
import { STORY_BAPTISM_THEMES, STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { InvitationView } from '@/components/site/invitation/InvitationView';
import { SiteFooter } from '@/components/site/shared/SiteFooter';
import { SiteHeader } from '@/components/site/shared/SiteHeader';
import { SiteShell } from '@/components/site/shared/SiteShell';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { invitationExtras, marqueeItems } from '@/lib/site/invitationPage';
import { siteProductLinks } from '@/lib/site/links';
import { sitePrices } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';

type PageProps = { hasPrices: boolean; themes: InvitationThemeCardDto[] };

// The page as the server builds it, with a config and designs written here.
function InvitationPage({ hasPrices, themes }: PageProps) {
    const t = useTranslations('SiteInvitation');
    const locale = useLocale() as Locale;
    const prices = sitePrices(hasPrices ? SITE_CONFIG : null, locale);
    const hrefs = Object.fromEntries(siteProductLinks(locale).map(({ href, key }) => [key, href]));

    return (
        <SiteShell
            footer={<SiteFooter liveOccasions={['WEDDING', 'BAPTISM']} packagesHref="/#paketa" page="invitation" />}
            header={<SiteHeader packagesHref="/#paketa" page="invitation" />}
            page="invitation"
        >
            <InvitationView
                extras={invitationExtras(prices, { qr: null, wishbook: null }, hrefs)}
                locale={locale}
                marquee={marqueeItems(locale, ['WEDDING', 'BAPTISM'])}
                prices={prices}
                t={t}
                themes={themes}
                tryDesigns={tryDesigns(hasPrices ? SITE_CONFIG : null, locale)}
            />
        </SiteShell>
    );
}

const meta = {
    title: 'Site/Invitation/Page',
    component: InvitationPage,
    decorators: [withAppContext],
    args: { hasPrices: true, themes: [...STORY_WEDDING_THEMES, ...STORY_BAPTISM_THEMES] },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof InvitationPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// The server gave neither prices nor designs: every other section stays.
export const WithoutPricesAndDesigns: Story = { args: { hasPrices: false, themes: [] }, tags: ['visual-desktop-only'] };
