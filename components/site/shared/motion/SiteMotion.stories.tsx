import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { Appear } from '@/components/site/shared/motion/Appear';
import { Loop } from '@/components/site/shared/motion/Loop';
import { SiteMotion } from '@/components/site/shared/motion/SiteMotion';
import type { SiteMove } from '@/lib/site/motion/types';
import { LandingMotionProvider } from '@/providers/LandingMotionProvider';

const RISE: SiteMove = {
    initial: { opacity: 0, transform: 'translateY(24px) scale(0.92)' },
    animate: { opacity: 1, transform: 'translateY(0px) scale(1)' },
    transition: { duration: 0.7, ease: [0.34, 1.4, 0.64, 1] },
};

const FLOAT: SiteMove = {
    animate: { transform: ['translateY(0%) rotate(0deg)', 'translateY(-12%) rotate(1.6deg)', 'translateY(0%) rotate(0deg)'] },
    transition: { duration: 6, ease: 'easeInOut' },
};

const PIECE = 'grid size-28 place-items-center rounded-3xl bg-[linear-gradient(90deg,#f26c6e,#ffc644)]';

function Pieces() {
    return (
        <LandingMotionProvider>
            {/* Two pieces of one scene */}
            <SiteMotion className="flex gap-6 p-10">
                <Loop className={PIECE} move={FLOAT} />
                <Loop className={PIECE} move={{ ...FLOAT, transition: { ...FLOAT.transition, delay: -3 } }} />
            </SiteMotion>
            {/* Below the screen: scroll to play it */}
            <div className="h-dvh" />
            <Appear className={PIECE} move={RISE} />
        </LandingMotionProvider>
    );
}

const meta = {
    title: 'Site/Shared/Movement',
    component: Pieces,
    // Moves all the time, so two captures never match.
    tags: ['visual-skip'],
} satisfies Meta<typeof Pieces>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
