import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { STORY_BAPTISM_THEMES, STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';

// Weddings and baptisms as the backend lists them; the other event types borrow the wedding pictures.
const EVERY_TYPE = SHOWCASE_EVENT_TYPES.flatMap((eventType) => {
    if (eventType === 'WEDDING') return STORY_WEDDING_THEMES;
    if (eventType === 'BAPTISM') return STORY_BAPTISM_THEMES;
    return STORY_WEDDING_THEMES.slice(0, 2).map((theme) => ({ ...theme, eventType, slug: `${eventType}-${theme.slug}` }));
});

const meta = {
    title: 'Site/Shared/Showcase',
    component: SiteShowcase,
    decorators: [
        (Story, { args }) => (
            <SiteShell footer={null} header={null} page={args.page}>
                <Story />
            </SiteShell>
        ),
        withAppContext,
    ],
    args: { page: 'home', themes: EVERY_TYPE },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof SiteShowcase>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const InvitationPage: Story = { args: { page: 'invitation' } };

export const OneEventType: Story = { args: { themes: STORY_WEDDING_THEMES.slice(0, 2) } };
