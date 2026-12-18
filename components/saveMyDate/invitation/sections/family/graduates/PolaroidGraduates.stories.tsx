import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LONG_NAME, LONG_UNIVERSITY, onDark, SectionStory, storyGraduates, storySection, withStoryFacts } from '@/.storybook/invitation';

const noStyles = { textStyles: {} };
const graduates = (list: ReturnType<typeof storyGraduates>) => storySection('graduates', { style: 'polaroids', graduates: list }, noStyles);

const meta = {
    title: 'SaveMyDate/Family/Graduates/Polaroids',
    component: SectionStory,
    parameters: { layout: 'fullscreen' },
    args: { section: graduates(storyGraduates(2)) },
} satisfies Meta<typeof SectionStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TwoGraduates: Story = {};

export const FunFacts: Story = { args: { section: graduates(withStoryFacts(storyGraduates(3))) } };

export const OneGraduate: Story = { args: { section: graduates(storyGraduates(1)) } };

export const SixGraduates: Story = { args: { section: graduates(storyGraduates(6)) } };

export const LongTexts: Story = {
    args: { section: graduates(storyGraduates(2).map((graduate) => ({ ...graduate, name: LONG_NAME, university: LONG_UNIVERSITY }))) },
};

// A graduate without a photo: a card of texts only, for a host too, since the cards are read-only (KAN-306).
export const WithoutPhotoGuest: Story = {
    args: { section: graduates([storyGraduates(1)[0], storyGraduates(2, false)[1]]) },
};

export const OnDarkBackground: Story = { args: { section: onDark(graduates(storyGraduates(2))) } };
