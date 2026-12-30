import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyAppConfig } from '@/.storybook/fixtures';
import { SiteFooter } from '@/components/site/shared/SiteFooter';
import { SiteShell } from '@/components/site/shared/SiteShell';
import type { AppConfigResponseDto } from '@/lib/api/types';
import type { SitePageKey } from '@/lib/site/links';

function FooterOnPage({ page }: { page: SitePageKey }) {
    return (
        <SiteShell footer={<SiteFooter liveOccasions={['WEDDING']} packagesHref="#paketa" page={page} />} header={null} page={page}>
            {null}
        </SiteShell>
    );
}

const fullConfig: AppConfigResponseDto = {
    ...storyAppConfig,
    newsletter: { ...storyAppConfig.newsletter, enabled: true },
    company: { name: 'Example Company', supportEmail: 'support@example.com', vatNumber: '123456789', gemiNumber: '123456789000' },
};

const signedOut = { user: null, event: null, member: null };

const meta = {
    title: 'Site/Shared/Footer',
    component: FooterOnPage,
    decorators: [withAppContext],
    args: { page: 'home' },
    parameters: { layout: 'fullscreen', app: { ...signedOut, appConfig: fullConfig }, nextjs: { navigation: { pathname: '/' } } },
} satisfies Meta<typeof FooterOnPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const ProductPage: Story = { args: { page: 'socialFeed' } };

// The server sends no company details and the newsletter is off.
export const WithoutServerDetails: Story = {
    parameters: { app: { ...signedOut, appConfig: { ...storyAppConfig, company: null } } },
};
