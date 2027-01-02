import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { STORY_BAPTISM_THEMES, STORY_WEDDING_THEMES } from '@/components/saveMyDate/storefront/storefrontStoryData';
import { SiteShell } from '@/components/site/shared/SiteShell';
import { SiteShowcase } from '@/components/site/shared/SiteShowcase';
import { SHOWCASE_EVENT_TYPES } from '@/lib/site/showcase';
import type { TryDesigns } from '@/lib/site/tryDesign';

// Weddings and baptisms as the backend lists them; the other event types borrow the wedding pictures.
const EVERY_TYPE = SHOWCASE_EVENT_TYPES.flatMap((eventType) => {
    if (eventType === 'WEDDING') return STORY_WEDDING_THEMES;
    if (eventType === 'BAPTISM') return STORY_BAPTISM_THEMES;
    return STORY_WEDDING_THEMES.slice(0, 2).map((theme) => ({ ...theme, eventType, slug: `${eventType}-${theme.slug}` }));
});

// Made-up prices. The longest one a page can show, on the design that is on screen first.
const TRY_DESIGNS: TryDesigns = {
    WEDDING: { amountMinor: 11990, currency: 'EUR', label: '119,90€', from: true },
    BAPTISM: { amountMinor: 6900, currency: 'EUR', label: '69€', from: false },
};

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
    args: { page: 'home', themes: EVERY_TYPE, tryDesigns: TRY_DESIGNS },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null } },
} satisfies Meta<typeof SiteShowcase>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const InvitationPage: Story = { args: { page: 'invitation' } };

export const OneEventType: Story = { args: { themes: STORY_WEDDING_THEMES.slice(0, 2) } };

// Nothing can be tried: no place for the button, and "all designs" keeps the coral look.
export const NothingToTry: Story = { args: { tryDesigns: {} } };

// The widths where the layout changes. The visual check has its own two, so these are for looking at.
const atWidth = (width: number): Story => ({
    globals: { viewport: { value: `w${width}` } },
    parameters: { viewport: { options: { [`w${width}`]: { name: `${width}px`, styles: { width: `${width}px`, height: '844px' } } } } },
});

export const Width360: Story = { ...atWidth(360), tags: ['visual-skip'] };

export const Width390: Story = { ...atWidth(390), tags: ['visual-skip'] };

export const Width601: Story = { ...atWidth(601), tags: ['visual-skip'] };

export const Width900: Story = { ...atWidth(900), tags: ['visual-skip'] };

export const Width1280: Story = { ...atWidth(1280), tags: ['visual-skip'] };
