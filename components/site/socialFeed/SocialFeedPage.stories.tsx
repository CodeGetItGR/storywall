import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';

import { withAppContext } from '@/.storybook/appContext';
import { withSiteSelection } from '@/.storybook/siteSelection';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SocialFeedSections } from '@/components/site/socialFeed/SocialFeedSections';
import type { Locale } from '@/i18n/config';
import type { EventTypeConvention } from '@/lib/api/types';
import { socialFeedLinks } from '@/lib/site/socialFeed/links';

const LIVE: EventTypeConvention[] = ['WEDDING', 'BAPTISM', 'GENDER_REVEAL', 'PRIVATE_PARTY'];

function SocialFeedPage() {
    return (
        <SocialFeedSections
            links={socialFeedLinks(useLocale() as Locale, { hasDesigns: true, live: LIVE, packages: 'shown' })}
            plans={<SitePlans size="product" />}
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
        withSiteSelection,
        withAppContext,
    ],
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof SocialFeedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WholePage: Story = {};
