import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';

import { withAppContext } from '@/.storybook/appContext';
import { WIZARD_THEME_001 } from '@/.storybook/wizardTheme';
import { THEME_FEED_SAMPLE_TIME } from '@/lib/themeFeed';

import ThemeDemoPage from './PageClient';

// A design's live demo, signed out: one of staging's wedding themes, painted art only.
const meta = {
    title: 'SaveMyDate/Pages/Live demo',
    component: ThemeDemoPage,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { user: null } },
    args: { theme: WIZARD_THEME_001, startAt: THEME_FEED_SAMPLE_TIME },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/invitation-fonts/files', () => HttpResponse.json([])));
    },
} satisfies Meta<typeof ThemeDemoPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Page: Story = {};
