import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useTranslations } from 'next-intl';

import { SiteButton } from '@/components/site/shared/SiteButton';
import { SiteShell } from '@/components/site/shared/SiteShell';

const SIZES = ['nav', 'home', 'product'] as const;

function Buttons() {
    const t = useTranslations('SiteShared');

    return (
        <SiteShell footer={null} header={null} page="home">
            <div className="flex flex-col gap-6 bg-[#fdeee9] p-6">
                {SIZES.map((size) => (
                    <div className="flex flex-wrap items-center gap-2.5" key={size}>
                        <SiteButton spark href="/events/new" size={size} variant="primary">
                            {t('getStarted')}
                        </SiteButton>
                        <SiteButton arrow href="#paketa" size={size} variant="secondary">
                            {t('links.packages')}
                        </SiteButton>
                    </div>
                ))}
            </div>
        </SiteShell>
    );
}

const meta = {
    title: 'Site/Shared/Button',
    component: Buttons,
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Buttons>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {};
