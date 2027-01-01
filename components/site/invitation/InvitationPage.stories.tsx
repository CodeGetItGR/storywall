import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale, useTranslations } from 'next-intl';

import { withAppContext } from '@/.storybook/appContext';
import { withSiteSelection } from '@/.storybook/siteSelection';
import { STORY_BAPTISM_THEMES, STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { InvitationView } from '@/components/site/invitation/InvitationView';
import { SiteFooter } from '@/components/site/shared/SiteFooter';
import { SiteHeader } from '@/components/site/shared/SiteHeader';
import { SiteShell } from '@/components/site/shared/SiteShell';
import type { Locale } from '@/i18n/config';
import type { InvitationThemeCardDto } from '@/lib/invitation/themeCatalogue';
import { SITE_CONFIG, SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import { marqueeItems } from '@/lib/site/invitationPage';
import { siteProductLinks } from '@/lib/site/links';
import { siteSettings } from '@/lib/site/settings';
import { tryDesigns } from '@/lib/site/tryDesign';

const NOTHING_ON_SALE = { ...SITE_CONFIG, planTiers: [] };

// The page as the server builds it, with a config and designs written here.
function InvitationPage({ themes }: { themes: InvitationThemeCardDto[] }) {
    const t = useTranslations('SiteInvitation');
    const locale = useLocale() as Locale;
    const hrefs = Object.fromEntries(siteProductLinks(locale).map(({ href, key }) => [key, href]));

    return (
        <SiteShell
            footer={
                <SiteFooter liveOccasions={['WEDDING', 'BAPTISM']} packagesHref="/#paketa" page="invitation" settings={siteSettings(SITE_CONFIG)} />
            }
            header={<SiteHeader packagesHref="/#paketa" page="invitation" />}
            page="invitation"
        >
            <InvitationView
                hrefs={hrefs}
                locale={locale}
                marquee={marqueeItems(locale, ['WEDDING', 'BAPTISM'])}
                openingPrice={null}
                t={t}
                themes={themes}
                tryDesigns={tryDesigns(SITE_CONFIG, locale)}
            />
        </SiteShell>
    );
}

const meta = {
    title: 'Site/Invitation/Page',
    component: InvitationPage,
    decorators: [withSiteSelection, withAppContext],
    args: { themes: [...STORY_WEDDING_THEMES, ...STORY_BAPTISM_THEMES] },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof InvitationPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// The server gave neither prices nor designs: every other section stays.
export const WithoutPricesAndDesigns: Story = {
    args: { themes: [] },
    parameters: { site: { config: NOTHING_ON_SALE } },
    tags: ['visual-desktop-only'],
};

// Its own prices, and what each extra adds to them.
export const Birthday: Story = {
    parameters: { site: { config: SITE_CONFIG_WITH_BIRTHDAYS, eventType: 'birthday' } },
    tags: ['visual-desktop-only'],
};
