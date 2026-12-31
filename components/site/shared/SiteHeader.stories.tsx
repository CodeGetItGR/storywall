import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyUser } from '@/.storybook/fixtures';
import { SiteHeader } from '@/components/site/shared/SiteHeader';
import { SiteShell } from '@/components/site/shared/SiteShell';
import type { SitePageKey } from '@/lib/site/links';

function HeaderOnPage({ page }: { page: SitePageKey }) {
    return (
        <SiteShell footer={null} header={<SiteHeader packagesHref="#paketa" page={page} />} page={page}>
            <div className="h-140" />
        </SiteShell>
    );
}

const meta = {
    title: 'Site/Shared/Header',
    component: HeaderOnPage,
    decorators: [withAppContext],
    args: { page: 'home' },
    parameters: { layout: 'fullscreen', app: { user: null, event: null, member: null }, nextjs: { navigation: { pathname: '/' } } },
} satisfies Meta<typeof HeaderOnPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {};

export const ProductPage: Story = {
    args: { page: 'qr' },
    parameters: { nextjs: { navigation: { pathname: '/qr-photo-sharing' } } },
};

export const SignedIn: Story = {
    parameters: { app: { user: storyUser, event: null, member: null } },
};

export const PhoneMenuSignedIn: Story = {
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
    parameters: { app: { user: storyUser, event: null, member: null } },
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(within(canvasElement).getByRole('button', { name: copyFor(globals).SiteShared.menuButton }));
    },
};

export const PhoneMenuOpen: Story = {
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals).SiteShared;
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: copy.menuButton }));
        await userEvent.click(canvas.getByRole('button', { name: copy.links.products }));
    },
};
