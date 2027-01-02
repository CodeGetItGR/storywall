import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyAppConfig } from '@/.storybook/fixtures';
import { SiteFooter } from '@/components/site/shared/SiteFooter';
import { SiteShell } from '@/components/site/shared/SiteShell';
import type { SitePageKey } from '@/lib/site/links';
import { type SiteSettings, siteSettings } from '@/lib/site/settings';

function FooterOnPage({ page, settings }: { page: SitePageKey; settings: SiteSettings }) {
    return (
        <SiteShell
            footer={<SiteFooter liveOccasions={['WEDDING']} packagesHref="#paketa" page={page} settings={settings} />}
            header={null}
            page={page}
        >
            {null}
        </SiteShell>
    );
}

const FULL = siteSettings({
    ...storyAppConfig,
    newsletter: { ...storyAppConfig.newsletter, enabled: true },
    company: { name: 'Example Company', supportEmail: 'support@example.com', vatNumber: '123456789', gemiNumber: '123456789000' },
});

const meta = {
    title: 'Site/Shared/Footer',
    component: FooterOnPage,
    decorators: [withAppContext],
    args: { page: 'home', settings: FULL },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null }, nextjs: { navigation: { pathname: '/' } } },
} satisfies Meta<typeof FooterOnPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const ProductPage: Story = { args: { page: 'socialFeed' } };

// The server sends no company details and the newsletter is off.
export const WithoutServerDetails: Story = { args: { settings: { company: null, newsletter: null } } };
