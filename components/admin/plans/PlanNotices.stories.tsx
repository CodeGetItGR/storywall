import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAdminShell } from '@/.storybook/admin';
import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { PlanNotices } from '@/components/admin/plans/PlanNotices';
import { usePlanNoticeLines } from '@/hooks/usePlanNoticeLines';
import type { PlanTierResponseDto, PlatformModuleResponseDto } from '@/lib/api/types';

const MODULES: PlatformModuleResponseDto[] = ['posts', 'gallery', 'wishbook'].map((moduleKey, sortOrder) => ({
    id: moduleKey,
    moduleKey,
    name: moduleKey,
    description: null,
    isEnabled: true,
    sortOrder,
}));

const small = eventPlanFixture({
    id: 'small',
    name: 'Photo QR',
    moduleKeys: ['gallery', 'wishbook'],
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 2_900 })],
    extensionOptions: [extensionFixture()],
    paidEventCount: 3,
});
const big = eventPlanFixture({
    id: 'big',
    name: 'Classic',
    moduleKeys: ['posts', 'gallery'],
    initialOptions: [extensionFixture({ kind: 'INITIAL', priceAmountMinor: 9_900 })],
});

// Made the way the screens make them, so the stories follow the language.
function Notices({ plan, plans, after }: { plan: PlanTierResponseDto; plans: PlanTierResponseDto[]; after?: PlanTierResponseDto }) {
    const { noticeLines, saveNoticeLines } = usePlanNoticeLines(plans, MODULES);
    return <PlanNotices lines={after ? saveNoticeLines(plan, after) : noticeLines(plan)} />;
}

const meta = {
    title: 'Admin/Plans/Notices',
    component: Notices,
    args: { plan: small, plans: [] },
    decorators: [withAdminShell],
    tags: ['visual-desktop-only'],
} satisfies Meta<typeof Notices>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LostUpgrade: Story = { args: { plans: [big] } };
export const NoExtension: Story = { args: { plan: { ...small, extensionOptions: [] } } };
export const PaidEvents: Story = { args: { after: { ...small, moduleKeys: ['gallery'] } } };
