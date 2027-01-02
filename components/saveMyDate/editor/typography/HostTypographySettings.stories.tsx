import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { withEditorChrome } from '@/.storybook/editor';
import { HostTypographySettings } from '@/components/saveMyDate/editor/typography/HostTypographySettings';
import type { TypographyPresetOption } from '@/lib/invitation/themeEditing';

// System fonts, so the visual check never waits on a web font.
const PAIRINGS: TypographyPresetOption[] = [
    { id: 'classic', name: 'Κλασικό', titleFont: 'Georgia,serif', bodyFont: 'Arial,sans-serif', buttonFont: null },
    { id: 'modern', name: 'Μοντέρνο', titleFont: 'Verdana,sans-serif', bodyFont: 'Georgia,serif', buttonFont: 'Verdana,sans-serif' },
    { id: 'gentle', name: 'Απαλό', titleFont: '"Times New Roman",serif', bodyFont: 'Tahoma,sans-serif', buttonFont: null },
];

const meta = {
    title: 'SaveMyDate/Editor/HostTypographySettings',
    component: HostTypographySettings,
    decorators: [withEditorChrome],
    args: {
        pairings: {
            presets: PAIRINGS,
            selectedId: 'classic',
            isLoading: false,
            preview: { title: 'Μαρία & Νίκος', body: 'Κυριακή 14 Ιουνίου 2026' },
            fontFaces: '',
            choose: fn(),
        },
        textColor: '#4f4a3f',
        themeColors: ['#b8dfd3', '#efe7ec', '#4f4a3f'],
        onTextColor: fn(),
    },
} satisfies Meta<typeof HostTypographySettings>;

export default meta;
type Story = StoryObj<typeof meta>;

// The host's panel: pairings on the invitation's names and date, then the text colour.
export const Default: Story = {
    play: async ({ args, canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByRole('radio', { name: 'Κλασικό' })).toHaveAttribute('aria-checked', 'true');
        await userEvent.click(canvas.getByRole('radio', { name: 'Μοντέρνο' }));
        await expect(args.pairings.choose).toHaveBeenCalledWith('modern');
    },
};

// An invitation with no title or date yet: each pairing is drawn on its own name.
export const NoTitleOrDate: Story = {
    args: { pairings: { ...meta.args.pairings, selectedId: null, preview: { title: null, body: null } } },
};

// The pairings are still loading.
export const Loading: Story = {
    args: { pairings: { ...meta.args.pairings, presets: [], isLoading: true } },
    // The rows pulse.
    tags: ['visual-skip'],
};

// No pairings for this event type: only the text colour.
export const NoPairings: Story = {
    args: { pairings: { ...meta.args.pairings, presets: [], selectedId: null } },
    tags: ['visual-skip'],
};
