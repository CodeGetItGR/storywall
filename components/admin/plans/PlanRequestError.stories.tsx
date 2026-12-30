import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAdminShell } from '@/.storybook/admin';
import { PlanRequestError } from '@/components/admin/plans/PlanRequestError';
import { ApiError } from '@/lib/api/client';
import type { PlanProblemDto } from '@/lib/api/types';

const NONE = { moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null };

const PROBLEMS: PlanProblemDto[] = [
    { ...NONE, code: 'NEEDS_POSTS', moduleKeys: ['stories', 'playlist', 'quiz_polls'] },
    { ...NONE, code: 'NEEDS_POSTS_OR_INVITATION', moduleKeys: ['rsvp', 'wishlist'] },
    { ...NONE, code: 'NOTHING_TO_OPEN' },
    { ...NONE, code: 'PRICE_TOO_LOW', kind: 'INITIAL', months: 3, minimumAmountMinor: 50, currency: 'EUR' },
    { ...NONE, code: 'NO_DURATION' },
];

const refusal = (errorCode: number, details: Record<string, unknown>) => new ApiError(409, { errorCode, details });

const meta = {
    title: 'Admin/Plans/Refusal',
    component: PlanRequestError,
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof PlanRequestError>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EveryProblem: Story = { args: { error: refusal(5231, { problems: PROBLEMS }) } };
export const Currency: Story = { args: { error: refusal(5021, { currency: 'XYZ' }) } };
export const PostsRequired: Story = { args: { error: refusal(5232, { eventCount: 3 }) } };
export const PlanInPriceTable: Story = { args: { error: refusal(5237, {}) } };
export const EventTypeHasPriceTable: Story = { args: { error: refusal(5238, {}) } };
