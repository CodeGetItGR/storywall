import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { withAdminShell } from '@/.storybook/admin';
import { PlanModuleIncludedSwitch } from '@/components/admin/plans/PlanModuleIncludedSwitch';

const meta = {
    title: 'Admin/Plans/IncludedSwitch',
    component: PlanModuleIncludedSwitch,
    args: { included: true, bringerName: null, onIncludedChangeAction: fn() },
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof PlanModuleIncludedSwitch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unlocked: Story = {};

// Schedule on a plan with Posts.
export const Locked: Story = { args: { bringerName: 'Posts' } };
