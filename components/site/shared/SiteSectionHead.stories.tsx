import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { SiteGradient, SiteSectionHead } from '@/components/site/shared/SiteSectionHead';
import { SiteShell } from '@/components/site/shared/SiteShell';

const meta = {
    title: 'Site/Shared/Section head',
    component: SiteSectionHead,
    decorators: [
        (Story, { args }) => (
            <SiteShell footer={null} header={null} page={args.size === 'home' ? 'home' : 'qr'}>
                <div className="py-10">
                    <Story />
                </div>
            </SiteShell>
        ),
    ],
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof SiteSectionHead>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Home: Story = {
    args: {
        eyebrow: 'Πακέτα',
        intro: 'Πάρε ένα προϊόν ή συνδύασέ τα. Όλα μένουν online για 12 μήνες.',
        size: 'home',
        title: (
            <>
                Κάθε εκδήλωση αξίζει <SiteGradient>το δικό της StoryWall.</SiteGradient>
            </>
        ),
    },
};

export const ProductPage: Story = {
    args: {
        intro: 'Τις μαζεύεις με δύο τρόπους.',
        size: 'product',
        title: (
            <>
                Οι καλύτερες φωτογραφίες <SiteGradient block>είναι στα κινητά των καλεσμένων.</SiteGradient>
            </>
        ),
    },
};
