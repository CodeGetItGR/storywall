import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { ComponentProps, CSSProperties } from 'react';
import { expect, waitFor, within } from 'storybook/test';

import { Countdown } from '@/components/feed/Countdown';
import { Header } from '@/components/feed/Header';
import { FeedModeSwitch } from '@/components/feed/layout/FeedModeSwitch';
import { eventThemeStyle } from '@/lib/eventTheme';
import { feedBackdropClassName, type FeedPageBackdrop } from '@/lib/feedPageBackdrop';
import { pageToneOf, pageToneProps, pageToneStyle } from '@/lib/pageTone';
import { cn } from '@/lib/utils';

const SOLID: FeedPageBackdrop = {
    color: '#dfe9e4',
    image: null,
    size: '',
    repeat: '',
    position: '',
    tiled: false,
    fixed: false,
    cardColor: '#f2f6f4',
};
const NAVY: FeedPageBackdrop = { ...SOLID, color: '#1B2A4A' };
const CORAL: FeedPageBackdrop = { ...SOLID, color: '#FF7A59' };

const noop = () => undefined;

const BLOCKS = ['bg-primary', 'bg-ink', 'bg-white', 'bg-primary', 'bg-ink', 'bg-white'];

// The header over a scrolling page of blocks in other colours.
function ThemedHeader({ backdrop, ...props }: ComponentProps<typeof Header> & { backdrop: FeedPageBackdrop | null }) {
    const tone = pageToneOf(backdrop?.color);
    const style = { ...eventThemeStyle(backdrop?.color), ...pageToneStyle(tone) } as CSSProperties;
    return (
        <div data-testid="page" className="no-scrollbar h-screen overflow-y-auto">
            <div data-event-scope="" {...pageToneProps(tone)} className={cn('bg-event', feedBackdropClassName(backdrop))} style={style}>
                {/* Page */}
                <div className="mx-auto max-w-2xl">
                    <Header {...props} />
                    {BLOCKS.map((color, index) => (
                        <div key={index} data-testid="block" className={cn('m-4 h-60 rounded-xl', color)} />
                    ))}
                </div>
            </div>
        </div>
    );
}

// Scrolls a block under the header, then checks its line shows. With reduced motion, as in the visual check, every
// style change is a 1ms transition (app/globals.css), so the line reads 0 until that ends.
const scrollUnder = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const page = await within(canvasElement).findByTestId('page');
    page.scrollTop = 150;
    page.dispatchEvent(new Event('scroll'));
    const fill = page.querySelector('.feed-backdrop-strip-fill')!;
    await waitFor(() => expect(getComputedStyle(fill, '::after').opacity).toBe('1'));
};

const meta = {
    title: 'Feed/Header',
    component: Header,
    args: { modeSwitch: <FeedModeSwitch mode="feed" onSelect={noop} /> },
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Header>;

export default meta;
type Story = StoryObj<typeof meta>;

// With the Invitation | Social Feed switch on the right.
export const WithSwitch: Story = {};

// An event without an invitation: the countdown in the switch's place. At its widest, more than 99 days away.
export const WithCountdown: Story = {
    args: { modeSwitch: undefined, countdown: <Countdown eventId="evt-story" time={Date.UTC(2027, 5, 12, 11, 59, 59)} /> },
};
export const WithCountdownStarted: Story = {
    args: { modeSwitch: undefined, countdown: <Countdown eventId="evt-story" time={Date.UTC(2020, 5, 12, 15)} /> },
};

// An event without an invitation and a date: the logo alone.
export const LogoOnly: Story = { args: { modeSwitch: undefined } };

// A solid bar with a thin line over what scrolls under it, on every kind of page.
export const ScrolledOnWall: Story = { render: (args) => <ThemedHeader {...args} backdrop={null} />, play: scrollUnder };
export const ScrolledOnSolid: Story = { render: (args) => <ThemedHeader {...args} backdrop={SOLID} />, play: scrollUnder };

// A dark page keeps the header dark, with a light logo; a middle colour gets dark text.
export const OnDarkSolid: Story = { render: (args) => <ThemedHeader {...args} backdrop={NAVY} /> };
export const OnMiddleSolid: Story = { render: (args) => <ThemedHeader {...args} backdrop={CORAL} /> };
export const ScrolledOnDarkSolid: Story = { render: (args) => <ThemedHeader {...args} backdrop={NAVY} />, play: scrollUnder };

// At the top there is no line.
export const AtTheTop: Story = { render: (args) => <ThemedHeader {...args} backdrop={SOLID} /> };
