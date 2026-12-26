import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BusinessEventsSection } from '@/components/business/BusinessEventsSection';
import type { BusinessEventDto } from '@/lib/api/types';

const EVENTS: BusinessEventDto[] = [
    { eventId: 'e1', title: 'Maria and Nikos', startAt: '2027-06-12T15:00:00Z', vendorType: 'PHOTOGRAPHER', guests: 80, views: 1200, open: true },
    { eventId: 'e2', title: 'Eleni turns 40', startAt: '2027-09-04T18:00:00Z', vendorType: 'PHOTOGRAPHER', guests: 35, open: true },
    { eventId: 'e3', title: 'Anna and Kostas', startAt: '2025-05-02T15:00:00Z', vendorType: 'PHOTOGRAPHER', guests: 120, views: 640, open: false },
];

const meta = {
    title: 'Business/BusinessEventsSection',
    component: BusinessEventsSection,
    args: {
        events: EVENTS,
        businessType: 'PHOTOGRAPHER',
        isLoading: false,
        loadFailed: false,
        hasMore: false,
        isLoadingMore: false,
        onLoadMoreAction: fn(),
        onRetryAction: fn(),
    },
    decorators: [
        (Story) => (
            <div className="mx-auto max-w-sm p-4">
                <Story />
            </div>
        ),
    ],
} satisfies Meta<typeof BusinessEventsSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const List: Story = {};

export const WithMore: Story = {
    args: { hasMore: true },
};

export const Empty: Story = {
    args: { events: [] },
};

export const LoadFailed: Story = {
    args: { events: [], loadFailed: true },
};

export const Loading: Story = {
    args: { events: [], isLoading: true },
};
