import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { withAdminShell } from '@/.storybook/admin';
import { PlanLimitFields } from '@/components/admin/PlanLimitFields';
import { NEW_PLAN_LIMITS, planLimitsOf } from '@/lib/adminPlanLimits';

const meta = {
    title: 'Admin/Plans/Limits',
    component: PlanLimitFields,
    args: { limits: NEW_PLAN_LIMITS, takesGuests: true, onChangeAction: fn() },
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof PlanLimitFields>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NothingPicked: Story = {};
export const UpTo: Story = { args: { limits: planLimitsOf({ storageBytes: 50 * 1024 ** 3, maxMembers: 150 }) } };
export const Unlimited: Story = { args: { limits: planLimitsOf({ storageBytes: null, maxMembers: null }) } };
export const WithoutPosts: Story = { args: { limits: planLimitsOf({ storageBytes: 50 * 1024 ** 3, maxMembers: 150 }), takesGuests: false } };
