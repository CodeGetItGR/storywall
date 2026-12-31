import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyWizardAppConfig } from '@/.storybook/fixtures';
import { STORY_BAPTISM_THEMES, STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { HomeSections } from '@/components/site/home/HomeSections';
import { SitePlans } from '@/components/site/shared/SitePlans';
import { SiteShell } from '@/components/site/shared/SiteShell';
import type { AppLandingReviewDto } from '@/lib/api/types';
import { SITE_CONFIG } from '@/lib/site/__fixtures__/siteConfig';
import { sitePrices } from '@/lib/site/prices';
import { tryDesigns } from '@/lib/site/tryDesign';

const PRICES = sitePrices(SITE_CONFIG, 'en');

// Made up, for the story only: the page shows approved reviews.
const REVIEWS: AppLandingReviewDto[] = ['WEDDING', 'BAPTISM', 'WEDDING'].map((eventType, index) => ({
    id: String(index),
    stars: 5 - (index % 2),
    comment: 'A test review for the story, long enough to fill two lines.',
    firstName: 'Name',
    role: 'HOST',
    eventType: eventType as AppLandingReviewDto['eventType'],
    locale: 'en',
}));

const meta = {
    title: 'Site/Home/Page',
    component: HomeSections,
    decorators: [
        (Story) => (
            <SiteShell footer={null} header={null} page="home">
                <Story />
            </SiteShell>
        ),
        withAppContext,
    ],
    args: {
        packages: 'shown',
        plans: <SitePlans prices={PRICES} size="home" />,
        prices: PRICES,
        reviews: [],
        themes: [...STORY_WEDDING_THEMES, ...STORY_BAPTISM_THEMES],
        tryDesigns: tryDesigns(SITE_CONFIG, 'en'),
    },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null, appConfig: storyWizardAppConfig } },
} satisfies Meta<typeof HomeSections>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: [] };

export const WithReviews: Story = { args: { reviews: REVIEWS }, tags: ['visual-desktop-only'] };
