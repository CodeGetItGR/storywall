import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, userEvent, waitFor } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { PAINTED_LOOK } from '@/components/openings/__fixtures__/OpeningStage';
import { EnvelopeOpening } from '@/components/openings/EnvelopeOpening';
import { OpeningOverlay } from '@/components/openings/OpeningOverlay';

const meta = {
    title: 'Feed/Openings/Overlay',
    component: OpeningOverlay,
    parameters: { layout: 'fullscreen' },
    args: {
        opening: { id: 'envelope', Component: EnvelopeOpening, look: PAINTED_LOOK },
        words: { title: 'Μαρία & Γιώργος', mark: { kind: 'initials', first: 'Μ', second: 'Γ' }, date: 'Κυριακή 29 Αυγούστου 2027' },
        lang: 'el',
        fontFaces: '',
        onUp: fn(),
        onSeen: fn(),
        onEnd: fn(),
    },
} satisfies Meta<typeof OpeningOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

// What a guest finds: the closed envelope, the hint and Skip.
export const Waiting: Story = {
    play: async () => {
        await waitForOpen('dialog');
    },
};

export const Skipped: Story = {
    tags: ['visual-skip'],
    play: async ({ args, globals }) => {
        await waitForOpen('dialog');
        await userEvent.click(screen.getByRole('button', { name: copyFor(globals).InvitationOpening.skip }));
        await expect(args.onSeen).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(args.onEnd).toHaveBeenCalledTimes(1));
    },
};
