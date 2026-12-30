import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';

import { withAppContext } from '@/.storybook/appContext';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SocialFeedSections } from '@/components/site/socialFeed/SocialFeedSections';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import type { SitePrice, SitePrices } from '@/lib/site/prices';
import { socialFeedLinks } from '@/lib/site/socialFeed/links';

const price = (label: string, from: boolean): SitePrice => ({ amountMinor: 0, currency: 'EUR', label, from });
const PRICES: SitePrices = {
    products: { INVITATION: price('75€', true), FEED: price('89€', true), QR: price('59€', true), WISHBOOK: price('49€', false) },
    bundle: { now: price('139€', false), before: '164€', saving: '25€', feedUpgrade: '64€' },
};
const LIVE: EventTypeConvention[] = ['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY'];

function SocialFeedPage() {
    return (
        <SocialFeedSections
            links={socialFeedLinks(useLocale() as Locale, { hasDesigns: true, live: LIVE, packages: 'shown' })}
            plans={<SitePlans prices={PRICES} size="product" />}
        />
    );
}

const meta = {
    title: 'Site/SocialFeed/Page',
    component: SocialFeedPage,
    decorators: [
        (Story) => (
            <SiteShell footer={null} header={null} page="socialFeed">
                <Story />
            </SiteShell>
        ),
        withAppContext,
    ],
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null, appConfig: SITE_CONFIG } },
} satisfies Meta<typeof SocialFeedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WholePage: Story = {};
