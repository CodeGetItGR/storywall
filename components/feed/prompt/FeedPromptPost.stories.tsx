import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { FeedPromptPost } from '@/components/feed/prompt/FeedPromptPost';
import type { FeedPromptEdit } from '@/hooks/useFeedPromptEdit';
import { eventThemeStyle } from '@/lib/eventTheme';
import { pageToneOf, pageToneProps, pageToneStyle } from '@/lib/pageTone';

// Sample wording in the story's language, as the host would write it in the app's.
const PROMPT = { el: 'Δείξτε μας τον πρώτο χορό!', en: 'Show us the first dance!' };
const PRESETS = {
    el: [
        { id: 'p1', kind: 'PHOTO_PROMPT', body: 'Τον πρώτο χορό' },
        { id: 'p2', kind: 'PHOTO_PROMPT', body: 'Την κοπή της τούρτας' },
        { id: 'p3', kind: 'PHOTO_PROMPT', body: 'Τη μεγαλύτερη αγκαλιά της βραδιάς' },
    ],
    en: [
        { id: 'p1', kind: 'PHOTO_PROMPT', body: 'The first dance' },
        { id: 'p2', kind: 'PHOTO_PROMPT', body: 'The cake cutting' },
        { id: 'p3', kind: 'PHOTO_PROMPT', body: 'The biggest hug of the night' },
    ],
};

type Viewer = 'guest' | 'host' | 'editing' | 'presets';
type PromptPostStoryProps = { viewer: Viewer; withPrompt: boolean; language: 'el' | 'en' };

// The post as each viewer sees it. The host's edit is a stand-in: its taps show in the Actions panel.
function PromptPostStory({ viewer, withPrompt, language }: PromptPostStoryProps) {
    const text = withPrompt ? PROMPT[language] : null;
    const editing = viewer === 'editing' || viewer === 'presets';
    const edit =
        viewer === 'guest'
            ? null
            : ({
                  slot: editing ? 'prompt' : null,
                  draft: editing ? (text ?? '') : null,
                  failed: false,
                  saving: false,
                  open: fn().mockName('open'),
                  cancel: fn().mockName('cancel'),
                  change: fn().mockName('change'),
                  submit: fn().mockName('submit'),
                  pick: fn().mockName('pick'),
                  presets: editing
                      ? { listOpen: viewer === 'presets', texts: PRESETS[language], loading: false, failed: false, toggleList: fn(), retry: fn() }
                      : null,
              } as unknown as FeedPromptEdit);
    return <FeedPromptPost author="Maria & Nikos" text={text} edit={edit} />;
}

const tone = pageToneOf('#dfe9e4');

const meta = {
    title: 'Feed/FeedPromptPost',
    component: PromptPostStory,
    args: { viewer: 'guest', withPrompt: true, language: 'en' },
    render: (args, { globals }) => <PromptPostStory {...args} language={globals.locale === 'el' ? 'el' : 'en'} />,
    decorators: [
        withAppContext,
        (Story) => (
            <div className="bg-event pt-6 pb-6" style={{ ...eventThemeStyle('#dfe9e4', { cardColor: '#ffffff' }), ...pageToneStyle(tone) }} {...pageToneProps(tone)}>
                <div className="mx-auto max-w-2xl">
                    <Story />
                </div>
            </div>
        ),
    ],
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof PromptPostStory>;

export default meta;
type Story = StoryObj<typeof meta>;

// A guest: the host's prompt and the photo slot.
export const GuestWithPrompt: Story = {
    play: async ({ canvasElement, globals }) => {
        const canvas = within(canvasElement);
        await expect(canvas.queryByRole('button', { name: copyFor(globals).FeedEditor.edit })).toBeNull();
    },
};

// KAN-344: the host's pencil on the post.
export const HostWithPrompt: Story = {
    args: { viewer: 'host' },
};

// A host without a prompt: the question it answers, and no photo slot. Guests see nothing.
export const HostEmpty: Story = {
    args: { viewer: 'host', withPrompt: false },
};

// The host edits the prompt in place.
export const HostEditing: Story = {
    args: { viewer: 'editing' },
};

// The ready-made prompts open under the text box.
export const HostEditingPresets: Story = {
    args: { viewer: 'presets', withPrompt: false },
};
