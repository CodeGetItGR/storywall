import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { withAppContext } from '@/.storybook/appContext';
import { storyUser, storyWizardAppConfig } from '@/.storybook/fixtures';
import { WizardThemeFormStub } from '@/.storybook/wizardTheme';
import { ThemeStep } from '@/components/event/create/wizard/theme/ThemeStep';

type Props = { uses?: boolean; isLoading?: boolean; error?: string | null };

// Framed like the pop-up: the whole screen on phones, a 440px card on desktop.
function ThemeStepStory({ uses, isLoading, error }: Props) {
    return (
        <div className="min-h-svh bg-white p-4 md:mx-auto md:mt-[5vh] md:w-110 md:rounded-3xl md:shadow-xl">
            <WizardThemeFormStub uses={uses} isLoading={isLoading} error={error}>
                <ThemeStep />
            </WizardThemeFormStub>
        </div>
    );
}

const meta = {
    title: 'CreateEvent/Wizard/ThemeStep',
    component: ThemeStepStory,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { user: storyUser, appConfig: storyWizardAppConfig } },
} satisfies Meta<typeof ThemeStepStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// Save my date themes as cards with Preview, the first picked.
export const SaveMyDateThemes: Story = { args: { uses: true } };

// The plans without a Save my date theme: the wall presets.
export const WallPresets: Story = { args: { uses: false } };

// Save my date themes still loading.
export const SaveMyDateLoading: Story = { args: { uses: true, isLoading: true } };
