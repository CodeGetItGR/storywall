import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';

import { LINK_EDIT_TOOLS, LONG_TEXT, LONG_TITLE, onDark, SectionStory, storySection } from '@/.storybook/invitation';
import { wallThemeDesign } from '@/lib/feedLayout';

const section = storySection('accommodation');
const stay = section.data.items[0];
const fullStay = { ...stay, phone: '6900000000', email: 'stay@example.com', mapUrl: 'https://maps.google.com/?q=Rhodes' };
const stays = (count: number) => Array.from({ length: count }, (_, index) => ({ ...fullStay, id: `h${index}`, name: `${stay.name} ${index + 1}` }));

const meta = {
    title: 'SaveMyDate/Info/AccommodationSection',
    component: SectionStory,
    parameters: { layout: 'fullscreen' },
    args: { section },
} satisfies Meta<typeof SectionStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneStay: Story = {};

export const FullDetails: Story = {
    args: { section: storySection('accommodation', { subtitle: 'Κοντά στον χώρο της δεξίωσης', items: [fullStay] }) },
};

export const TwoStays: Story = {
    args: { section: storySection('accommodation', { items: stays(2) }) },
};

export const OddStayCount: Story = {
    args: { section: storySection('accommodation', { items: stays(3) }) },
};

export const WithoutWebsite: Story = {
    args: { section: storySection('accommodation', { items: [{ ...fullStay, website: '' }] }) },
};

// No icon without its detail, and the phone can be tapped.
export const PhoneOnly: Story = {
    args: { section: storySection('accommodation', { items: [{ ...fullStay, email: '' }] }) },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelectorAll('.stay-icon')).toHaveLength(1);
        await expect(canvasElement.querySelector('a.stay-contact-item')).toHaveAttribute('href', 'tel:6900000000');
    },
};

export const WithoutContact: Story = {
    args: { section: storySection('accommodation', { items: [{ ...fullStay, phone: '', email: '' }] }) },
    play: async ({ canvasElement }) => {
        await expect(canvasElement.querySelector('.stay-icon')).toBeNull();
    },
};

// The feed of an event with no theme: dark buttons, light text.
export const NoTheme: Story = {
    args: { section: storySection('accommodation', { items: [fullStay] }), theme: wallThemeDesign(null) },
    play: async ({ canvasElement }) => {
        const button = canvasElement.querySelector<HTMLElement>('.theme-btn');
        if (!button) throw new Error('The button is missing');
        await expect(getComputedStyle(button).color).toBe('rgb(255, 255, 255)');
    },
};

// What the host sees in the editor: the headings and the grey hints. Guests see nothing of it (KAN-294).
export const NoStays: Story = {
    args: { hostEventType: 'WEDDING', section: storySection('accommodation', { items: [] }) },
};

export const LongContent: Story = {
    args: {
        section: storySection('accommodation', {
            title: LONG_TITLE,
            subtitle: LONG_TEXT,
            items: stays(2).map((item) => ({ ...item, name: LONG_TITLE, address: LONG_TEXT })),
        }),
    },
};

export const OnDarkBackground: Story = {
    args: { section: onDark(storySection('accommodation', { items: stays(2), cardStyle: undefined })) },
};

// What the host sees in the editor: both link buttons, the empty website greyed.
export const HostEditing: Story = {
    args: { section: storySection('accommodation', { items: [{ ...fullStay, website: '' }] }), canvasTools: LINK_EDIT_TOOLS },
};
