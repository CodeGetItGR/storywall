import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyWizardAppConfig } from '@/.storybook/fixtures';
import { withSiteSelection } from '@/.storybook/siteSelection';
import { STORY_BAPTISM_THEMES, STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { HomeReviews } from '@/components/site/home/HomeReviews';
import { HomeSections } from '@/components/site/home/HomeSections';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SITE_CONFIG, SITE_CONFIG_WITH_BIRTHDAYS } from '@/lib/site/__fixtures__/siteConfig';
import type { SiteReview } from '@/lib/site/reviews';
import { tryDesigns } from '@/lib/site/tryDesign';

// Made up, for the story only: the page shows approved reviews.
const REVIEWS: SiteReview[] = (['Wedding', 'Baptism', 'Wedding'] as const).map((eventName, index) => ({
    id: String(index),
    stars: 5 - (index % 2),
    comment: 'A test review for the story, long enough to fill two lines.',
    firstName: 'Name',
    role: 'HOST',
    eventName,
    eventType: eventName === 'Wedding' ? 'WEDDING' : 'BAPTISM',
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
        withSiteSelection,
        withAppContext,
    ],
    args: {
        reviews: [],
        themes: [...STORY_WEDDING_THEMES, ...STORY_BAPTISM_THEMES],
        tryDesigns: tryDesigns(SITE_CONFIG, 'en'),
    },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null, appConfig: storyWizardAppConfig } },
} satisfies Meta<typeof HomeSections>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { tags: [] };

// The reviews alone: the rest of the page is in Default.
export const WithReviews: Story = {
    args: { reviews: REVIEWS },
    tags: ['visual-desktop-only'],
    render: ({ reviews }) => <HomeReviews reviews={reviews} />,
};

// The birthday's prices all the way down the page.
export const Birthday: Story = { parameters: { site: { config: SITE_CONFIG_WITH_BIRTHDAYS, eventType: 'birthday' } }, tags: ['visual-desktop-only'] };
