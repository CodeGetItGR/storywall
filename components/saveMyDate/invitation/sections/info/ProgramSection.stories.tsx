import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LONG_TEXT, LONG_TITLE, onDark, SectionStory, storySection } from '@/.storybook/invitation';
import { ScheduleLockNote } from '@/components/saveMyDate/editor/ScheduleLockNote';

const rows = [
    { id: 'p1', time: '18:00', label: 'Μυστήριο' },
    { id: 'p2', time: '20:00', label: 'Δεξίωση' },
    { id: 'p3', time: '21:30', label: 'Δείπνο' },
    { id: 'p4', time: '23:00', label: 'Πάρτι' },
];
const section = storySection('program');

const meta = {
    title: 'SaveMyDate/Info/ProgramSection',
    component: SectionStory,
    parameters: { layout: 'fullscreen' },
    args: { section },
} satisfies Meta<typeof SectionStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneRow: Story = {};

export const OddRowCount: Story = {
    args: { section: storySection('program', { items: rows.slice(0, 3) }) },
};

export const EvenRowCount: Story = {
    args: { section: storySection('program', { items: rows }) },
};

// What the host sees in the editor: the headings and the grey hints. Guests see nothing of it (KAN-294).
export const NoRows: Story = {
    args: { hostEventType: 'WEDDING', section: storySection('program', { items: [] }) },
};

export const LongContent: Story = {
    args: { section: storySection('program', { title: LONG_TITLE, items: rows.map((row) => ({ ...row, label: LONG_TEXT })) }) },
};

export const OnDarkBackground: Story = {
    args: { section: onDark(storySection('program', { items: rows })) },
};

// The host's view while the event has no session: the saved rows, with the note pointing to the event's schedule (KAN-326).
const scheduleNote = () => <ScheduleLockNote href="/events/story/tools/schedule" />;

export const HostNoSessions: Story = {
    args: { section: storySection('program', { items: rows.slice(0, 3) }), scheduleNote },
};

export const HostNoSessionsOnDark: Story = {
    args: { section: onDark(storySection('program', { items: rows.slice(0, 3) })), scheduleNote },
};
