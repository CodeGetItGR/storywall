import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { labelsFor, LONG_TITLE, onDark, SectionStory, storySection } from '@/.storybook/invitation';

const section = storySection('gift');

const meta = {
    title: 'SaveMyDate/Info/GiftSection',
    component: SectionStory,
    parameters: { layout: 'fullscreen' },
    args: { section },
} satisfies Meta<typeof SectionStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

// The IBAN stays inside its box, also with reduced motion on. It is fitted after the first render.
export const LongContent: Story = {
    args: { section: storySection('gift', { title: LONG_TITLE, bank: LONG_TITLE, iban: 'GR00 0000 0000 0000 0000 0000 0000 0000 0000 0000 0000' }) },
    play: async ({ canvasElement }) => {
        const box = canvasElement.querySelector<HTMLElement>('.iban');
        const text = box?.querySelector<HTMLElement>('.text-block');
        if (!box || !text) throw new Error('The IBAN is missing');
        await waitFor(() => expect(text.scrollWidth).toBeLessThanOrEqual(box.clientWidth));
    },
};

// With the account's holder, above the bank.
export const WithAccountHolder: Story = {
    args: { section: storySection('gift', { accountHolder: 'Μαρία Παπαδοπούλου' }) },
    play: async ({ canvasElement }) => {
        await expect(within(canvasElement).getByText('Μαρία Παπαδοπούλου')).toBeVisible();
    },
};

// What the host sees in the editor: the headings and the grey hints. Guests see nothing of it (KAN-294).
export const Empty: Story = {
    args: { hostEventType: 'WEDDING', section: storySection('gift', { title: '', bank: '', iban: '' }) },
};

// Nothing to copy, so no copy button.
export const WithoutIban: Story = {
    args: { section: storySection('gift', { iban: '' }) },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.gift-copy-btn')).toBeNull();
    },
};

export const OnDarkBackground: Story = {
    args: { section: onDark(section) },
};

// "Copied" goes back to "Copy" by itself after a moment, so this can't be a stable capture.
export const CopiesIban: Story = {
    tags: ['visual-skip'],
    beforeEach() {
        const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: fn(async () => {}) } });
        return () => {
            if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
            else Reflect.deleteProperty(navigator, 'clipboard');
        };
    },
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        const labels = labelsFor(globals);
        await userEvent.click(canvas.getByRole('button', { name: labels.copy }));
        await expect(await canvas.findByText(labels.copied)).toBeVisible();
        await expect(navigator.clipboard.writeText).toHaveBeenCalledWith(section.data.iban);
    },
};
