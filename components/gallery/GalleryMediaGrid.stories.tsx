import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { storyPhotos } from '@/.storybook/fixtures';
import { GalleryMediaGrid } from '@/components/gallery/GalleryMediaGrid';


const meta = {
    title: 'Gallery/GalleryMediaGrid',
    component: GalleryMediaGrid,
    args: {
        isLoading: false,
        isFetchingNextPage: false,
        items: storyPhotos,
        selectedIds: new Set<string>(),
        selectionMode: false,
        loadMoreRef: fn(),
        onMediaClick: fn(),
        onMediaPointerDown: fn(),
        onMediaPointerEnd: fn(),
        onMediaContextMenu: fn(),
    },
} satisfies Meta<typeof GalleryMediaGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Photos: Story = {};

export const Selecting: Story = {
    args: { selectionMode: true, selectedIds: new Set(['m2']) },
};
