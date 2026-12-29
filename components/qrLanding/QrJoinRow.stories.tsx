import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useTranslations } from 'next-intl';

import { DemoQrJoinActions } from '@/components/demo/DemoQrJoinActions';
import { QrJoinRow } from '@/components/qrLanding/QrJoinRow';

const meta = {
    title: 'QrLanding/QrJoinRow',
    component: QrJoinRow,
    args: {
        icon: '/icons/balloon.svg',
        title: '',
        line: null,
        accountHrefs: { register: '/register?invite=inv-story', login: '/login?invite=inv-story' },
    },
    render: function Render(args) {
        const t = useTranslations('QrCodePage');
        return <QrJoinRow {...args} title={t('choices.join')} line={t('choices.joinLine')} />;
    },
    decorators: [
        (Story) => (
            <div className="max-w-sm bg-background p-6">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof QrJoinRow>;

export default meta;
type Story = StoryObj<typeof meta>;

// A guest without an account: sign-up and log-in inside the row.
export const Guest: Story = {};

// The demo: the plans, and the way back to the demo.
export const Demo: Story = {
    args: { accountHrefs: null, actions: <DemoQrJoinActions plansHref="/#pricing" demoHref="/demo/wedding/feed" /> },
};
