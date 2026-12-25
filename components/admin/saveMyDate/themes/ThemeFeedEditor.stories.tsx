import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { stagingSlot, WEDDING_001_THEME } from '@/.storybook/stagingThemes';
import { waitForOpen } from '@/.storybook/waitForOpen';
import ThemeFeedPage from '@/app/(main)/(admin)/admin/save-my-date/themes/[themeId]/feed/PageClient';
import { storyTheme } from '@/components/admin/saveMyDate/themes/invitationThemeStoryData';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { InvitationSection } from '@/lib/invitation/sections';

// The theme's feed version: the feed's own blocks with a Dress code after the details, on a background colour.
function feedVersion(themeId: string) {
    const base = defaultFeedLayout();
    const [cover, details, rsvp] = base.sections;
    return {
        ...base,
        themeId,
        overrides: { backgroundColor: '#F4EDE4' },
        sections: [cover, details, { ...(SAMPLE_SECTIONS.dressCode as InvitationSection), id: 'dress' }, rsvp],
    };
}

// Γάμος 001's painted backgrounds, as its images on the admin API.
const PAINTED = ['wedding-001-top', 'wedding-001-content'].flatMap((name) =>
    ['mobile', 'desktop'].map((size) => ({ assetId: `${name}-${size}`, url: `/storybook-assets/themes/${name}-${size}.webp`, width: 1200, height: 1600 })),
);

function paintedTheme(overrides: Partial<ReturnType<typeof storyTheme>> = {}) {
    const design = { ...WEDDING_001_THEME, backgrounds: { ...WEDDING_001_THEME.backgrounds, extra: stagingSlot('wedding-001-content') } };
    return storyTheme({ design: design as unknown as Record<string, unknown>, assets: PAINTED as ReturnType<typeof storyTheme>['assets'], ...overrides });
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

const paintedHandler = (overrides?: Parameters<typeof paintedTheme>[0]) => http.get('*/api/admin/invitation-themes/:id', () => HttpResponse.json(paintedTheme(overrides)));

const panel = (globals: Parameters<typeof copyFor>[0]) =>
    within(document.body).findByRole('complementary', { name: copyFor(globals).AdminPage.invitationThemes.design.open }, { timeout: 10_000 });

async function openTab(globals: Parameters<typeof copyFor>[0], tab: 'images' | 'card') {
    const side = await panel(globals);
    await userEvent.click(within(side).getByRole('button', { name: copyFor(globals).AdminPage.invitationThemes.design.tabs[tab] }));
    return side;
}

// The design panel at the side: colours, backgrounds, fonts.
export const DesignStyle: Story = {
    tags: ['visual-desktop-only'],
    beforeEach({ msw }) {
        msw.use(paintedHandler());
    },
    play: async ({ globals }) => {
        await panel(globals);
    },
};

export const DesignImages: Story = {
    tags: ['visual-desktop-only'],
    beforeEach({ msw }) {
        msw.use(paintedHandler());
    },
    play: async ({ globals }) => {
        await openTab(globals, 'images');
    },
};

export const DesignCard: Story = {
    tags: ['visual-desktop-only'],
    beforeEach({ msw }) {
        msw.use(paintedHandler());
    },
    play: async ({ globals }) => {
        await openTab(globals, 'card');
    },
};

// On a phone the panel is a sheet, opened from its button.
export const DesignOnPhone: Story = {
    tags: ['visual-mobile-only'],
    globals: { viewport: { value: 'mobile' } },
    beforeEach({ msw }) {
        msw.use(paintedHandler());
    },
    play: async ({ globals }) => {
        const words = copyFor(globals).AdminPage.invitationThemes.design;
        await userEvent.click(await within(document.body).findByRole('button', { name: words.open }, { timeout: 10_000 }));
        const sheet = await waitForOpen('dialog');
        await waitFor(() => expect(within(sheet).getByRole('button', { name: words.tabs.style })).toBeVisible());
    },
};

// A Graduation theme opens with that event type's sections.
export const Graduation: Story = {
    tags: ['visual-desktop-only'],
    beforeEach({ msw }) {
        msw.use(paintedHandler({ eventType: 'GRADUATION', name: 'Αποφοίτηση 001', slug: 'apofoitisi-001' }));
    },
    play: async ({ globals }) => {
        await panel(globals);
    },
};

// Another admin saved the theme first.
export const SavedElsewhere: Story = {
    tags: ['visual-desktop-only'],
    beforeEach({ msw }) {
        msw.use(
            paintedHandler(),
            http.put('*/api/admin/invitation-themes/:id', () =>
                HttpResponse.json(
                    { status: 409, errorCode: 5201, title: 'Conflict' },
                    { status: 409, headers: { 'Content-Type': 'application/problem+json' } },
                ),
            ),
        );
    },
    play: async ({ globals, canvasElement }) => {
        const copy = copyFor(globals).InvitationEditor;
        const side = await panel(globals);
        await userEvent.selectOptions(within(side).getByRole('combobox', { name: copy.themeStyle.photoShape }), 'oval');
        await userEvent.click(within(canvasElement).getByRole('button', { name: copy.save }));
        const dialog = await waitForOpen('dialog');
        await expect(await within(dialog).findByText(copy.themeConflictTitle)).toBeInTheDocument();
    },
};
