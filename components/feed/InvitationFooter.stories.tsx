import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { onDarkPage, onMiddlePage, onPage } from '@/.storybook/pageTone';
import { InvitationFooter } from '@/components/feed/InvitationFooter';
import { PageEndLine } from '@/components/feed/layout/PageEndLine';

// Straight on the page, where the invitation has no section to hold it. In a section: Feed/Layout/InvitationClosingLine.
const meta = {
    title: 'Feed/InvitationFooter',
    component: InvitationFooter,
    render: () => (
        <PageEndLine>
            <InvitationFooter />
        </PageEndLine>
    ),
} satisfies Meta<typeof InvitationFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnLightPage: Story = { decorators: [onPage('#dfe9e4')] };
export const OnDarkPage: Story = { decorators: [onDarkPage] };
export const OnMiddlePage: Story = { decorators: [onMiddlePage] };
