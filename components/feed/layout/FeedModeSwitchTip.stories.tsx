import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, within } from 'storybook/test';

import { copyFor } from '@/.storybook/copy';
import { Header } from '@/components/feed/Header';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { FeedModeSwitchTip } from '@/components/feed/layout/FeedModeSwitchTip';
import type { FeedModeSwitchTipState } from '@/hooks/useFeedModeSwitchTip';
import { MODE_SWITCH_TIP_STEPS } from '@/lib/feedMode';

const OPEN_TIP: FeedModeSwitchTipState = {
    isOpen: true,
    step: MODE_SWITCH_TIP_STEPS[0],
    index: 0,
    total: 1,
    isFirst: true,
    isLast: true,
    start: fn(),
    next: fn(),
    back: fn(),
    close: fn(),
};

const meta = {
    title: 'Feed/Layout/FeedModeSwitchTip',
    component: FeedModeSwitchTip,
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story) => (
            <div className="relative h-svh bg-event">
                {/* The feed's header with the switch the tip lights up */}
                <Header modeSwitch={<FeedModeSwitch mode="feed" onSelect={fn()} />} />
                <Story />
            </div>
        ),
    ],
    args: { tip: OPEN_TIP },
} satisfies Meta<typeof FeedModeSwitchTip>;

export default meta;
type Story = StoryObj<typeof meta>;

// The first time the switch shows: it is lit, with a card that says what it does and a Done button only.
export const FirstTime: Story = {
    play: async ({ canvasElement, globals }) => {
        const copy = copyFor(globals);
        const page = within(canvasElement.ownerDocument.body);
        const card = page.getByRole('dialog', { name: copy.FeedLayout.modeSwitchTip.title });
        await expect(card).toHaveAccessibleDescription(copy.FeedLayout.modeSwitchTip.body);
        await expect(within(card).getByRole('button', { name: copy.InvitationEditor.tour.done })).toBeVisible();
        await expect(within(card).queryByRole('button', { name: copy.InvitationEditor.tour.skip })).toBeNull();
    },
};
