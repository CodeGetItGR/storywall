import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { ReactNode } from 'react';
import { fn } from 'storybook/test';

import { TranslateToggle } from '@/components/feed/post/TranslateToggle';
import type { ContentTranslationState } from '@/hooks/useContentTranslation';

const idle: ContentTranslationState = {
    canTranslate: true,
    isShowingTranslation: false,
    translatedText: null,
    displayText: 'Να ζήσετε!',
    isPending: false,
    error: false,
    isUnavailable: false,
    toggle: fn(),
};

function DarkBackdrop(Story: () => ReactNode) {
    return (
        <div className="bg-black p-4">
            <Story />
        </div>
    );
}

const meta = {
    title: 'Feed/Post/TranslateToggle',
    component: TranslateToggle,
    args: { translation: idle },
} satisfies Meta<typeof TranslateToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};

export const Pending: Story = {
    // The spinner turns, so a capture is never stable.
    tags: ['visual-skip'],
    args: { translation: { ...idle, isPending: true } },
};

export const Translated: Story = {
    args: { translation: { ...idle, isShowingTranslation: true, translatedText: 'Congratulations!', displayText: 'Congratulations!' } },
};

export const Failed: Story = {
    args: { translation: { ...idle, error: true } },
};

export const Unavailable: Story = {
    args: { translation: { ...idle, isUnavailable: true } },
};

export const OnDark: Story = {
    args: { translation: idle, tone: 'onDark' },
    decorators: [DarkBackdrop],
};
