import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { storyMedia, storyPhotos } from '@/.storybook/fixtures';
import { GalleryViewer } from '@/components/gallery/GalleryViewer';

const meta = {
    title: 'Gallery/GalleryViewer',
    component: GalleryViewer,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen' },
    args: {
        media: storyPhotos[0],
        canDownloadOriginal: false,
        canDelete: false,
        canReport: true,
        reportOpen: false,
        deleteOpen: false,
        originalError: null,
        isDownloadingOriginal: false,
        hasPrevious: true,
        hasNext: true,
        onClose: fn(),
        onDownloadOriginal: fn(),
        onDelete: fn(),
        onReport: fn(),
        onPrevious: fn(),
        onNext: fn(),
    },
} satisfies Meta<typeof GalleryViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {};

export const Host: Story = {
    args: { canDownloadOriginal: true, canDelete: true, hasPrevious: false },
};

export const VideoProcessing: Story = {
    args: { media: storyMedia('processing', { mediaType: 'VIDEO', status: 'PROCESSING', mediaUrl: null, thumbnailUrl: null }) },
};
