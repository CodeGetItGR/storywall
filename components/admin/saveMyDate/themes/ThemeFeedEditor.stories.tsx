import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import ThemeFeedPage from '@/app/(main)/(admin)/admin/save-my-date/themes/[themeId]/feed/PageClient';
import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

// The theme's feed version: the feed's own blocks with a Dress code after the description, on a background colour.
function feedVersion(themeId: string) {
    const base = defaultFeedLayout();
    const [cover, details, description, rsvp] = base.sections;
    return {
        ...base,
        themeId,
        overrides: { backgroundColor: '#F4EDE4' },
        sections: [cover, details, description, { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' }, rsvp],
    };
}

// An admin's Save my date theme on the sample feed, in the hosts' edit mode (KAN-280).
const meta = {
    title: 'Admin/SaveMyDate/Themes/ThemeFeedEditor',
    component: ThemeFeedPage,
    args: { themeId: 'theme-1' },
    parameters: { layout: 'fullscreen' },
    decorators: [withAppContext],
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/admin/invitation-themes/:id', () => HttpResponse.json(storyTheme())),
            http.get('*/api/invitation-fonts/files', () => HttpResponse.json([])),
            http.get('*/api/invitation-*', () => HttpResponse.json([])),
        );
    },
} satisfies Meta<typeof ThemeFeedPage>;

export default meta;
type Story = StoryObj<typeof meta>;

// No feed version yet: what a host picking the theme gets today.
export const Opening: Story = {};

// Its feed version, saved earlier.
export const FeedVersion: Story = {
    beforeEach({ msw }) {
        const theme = storyTheme();
        msw.use(
            http.get('*/api/admin/invitation-themes/:id', () =>
                HttpResponse.json({ ...theme, feedDocument: feedVersion(String((theme.document as { themeId?: string }).themeId)) }),
            ),
        );
    },
};
