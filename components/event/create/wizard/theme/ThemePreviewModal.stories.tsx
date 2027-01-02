import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { delay, http, HttpResponse } from 'msw';
import { fn } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { storyUser, storyWizardAppConfig } from '@/.storybook/fixtures';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { WIZARD_THEME_001, WIZARD_THEME_SLUGS, WizardThemeFormStub } from '@/.storybook/wizardTheme';
import { ThemePreviewModal } from '@/components/event/create/wizard/theme/ThemePreviewModal';

type Props = { slug: string | null; name: string; onPick: (slug: string) => void; onClose: () => void };

function ThemePreviewModalStory({ slug, name, onPick, onClose }: Props) {
    return (
        <WizardThemeFormStub>
            <ThemePreviewModal slug={slug} name={name} fontFaces="" onPick={onPick} onClose={onClose} />
        </WizardThemeFormStub>
    );
}

const THEME_URL = '*/api/invitation-themes/:slug';

const meta = {
    title: 'CreateEvent/Wizard/ThemePreviewModal',
    component: ThemePreviewModalStory,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { user: storyUser, appConfig: storyWizardAppConfig } },
    args: { slug: WIZARD_THEME_SLUGS.first, name: 'Γάμος 001', onPick: fn(), onClose: fn() },
    beforeEach({ msw }) {
        msw.use(http.get('*/api/invitation-fonts/files', () => HttpResponse.json([])));
    },
    play: async () => {
        await waitForOpen('dialog');
    },
} satisfies Meta<typeof ThemePreviewModalStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// The theme on the wizard's sample event, with Pick theme at the bottom.
export const Ready: Story = {
    beforeEach({ msw }) {
        msw.use(http.get(THEME_URL, () => HttpResponse.json(WIZARD_THEME_001)));
    },
};

// The theme's answer never arrives.
export const Loading: Story = {
    beforeEach({ msw }) {
        msw.use(
            http.get(THEME_URL, async () => {
                await delay('infinite');
                return HttpResponse.json(WIZARD_THEME_001);
            }),
        );
    },
};

export const Failed: Story = {
    beforeEach({ msw }) {
        msw.use(http.get(THEME_URL, () => HttpResponse.json({ status: 500, errorCode: 'INTERNAL_ERROR' }, { status: 500 })));
    },
};
