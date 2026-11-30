import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAdminShell } from '@/.storybook/admin';
import {
    emptyTranslationUsageFixture,
    hiddenEventsTranslationUsageFixture,
    translationUsageFixture,
} from '@/components/admin/moduleUsage/__fixtures__/translationUsage';
import { TranslationUsageSection } from '@/components/admin/moduleUsage/TranslationUsageSection';
import { translationUsageView } from '@/lib/adminTranslationUsage';

const meta = {
    title: 'Admin/ModuleUsage/TranslationUsageSection',
    component: TranslationUsageSection,
    decorators: [withAdminShell],
    globals: { viewport: { value: 'desktop' } },
    args: { view: translationUsageView('en', translationUsageFixture()), isLoading: false, error: null },
} satisfies Meta<typeof TranslationUsageSection>;

export default meta;
type Story = StoryObj<typeof meta>;

// The admin console is desktop-first: captured at 1280px only.
export const Default: Story = { tags: ['visual-desktop-only'] };

export const EventsHidden: Story = {
    tags: ['visual-desktop-only'],
    args: { view: translationUsageView('en', hiddenEventsTranslationUsageFixture()) },
};

export const Loading: Story = {
    tags: ['visual-desktop-only'],
    args: { view: undefined, isLoading: true },
};

export const Empty: Story = {
    tags: ['visual-desktop-only'],
    args: { view: translationUsageView('en', emptyTranslationUsageFixture()) },
};
