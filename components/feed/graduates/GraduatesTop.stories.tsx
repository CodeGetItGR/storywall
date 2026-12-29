import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';
import { fn } from 'storybook/test';

import { LONG_NAME, STORY_THEME, storyGraduates, storyInvitationMedia } from '@/.storybook/invitation';
import { GraduatesEmptyTop } from '@/components/feed/graduates/GraduatesEmptyTop';
import { GraduatesTop } from '@/components/feed/graduates/GraduatesTop';
import { FeedLook, FeedNative } from '@/components/feed/layout/FeedLook';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { buildRenderContext } from '@/lib/invitation/render';
import type { Graduate } from '@/lib/invitation/sections';

const ctx = buildRenderContext(defaultFeedLayout(), STORY_THEME, storyInvitationMedia);

// storyGraduates has six; the seventh brings the last photo.
const SEVEN: Graduate[] = [
    ...storyGraduates(6),
    { id: 'graduate-6', name: 'Σοφία', degree: 'Πτυχίο Φαρμακευτικής', university: 'ΑΠΘ', photo: { source: 'media', mediaId: 'm-grad-7' } },
];

const LONG_NAMES: Graduate[] = [LONG_NAME, 'Χαράλαμπος Κωνσταντινόπουλος', 'Παναγιώτης Παπαδημητρόπουλος', 'Αικατερίνη Αναστασοπούλου', 'Μαρία'].map(
    (name, index) => ({ ...SEVEN[index], name, degree: 'Πτυχίο Ηλεκτρολόγων Μηχανικών και Μηχανικών Υπολογιστών' }),
);

// The feed's invitation look around the top, as on the page.
function Look({ children }: { children: ReactNode }) {
    const locale = useLocale();
    return (
        <FeedLook ctx={ctx} lang={locale} fontFaces="">
            <FeedNative>
                <div className="mx-auto max-w-2xl py-3">{children}</div>
            </FeedNative>
        </FeedLook>
    );
}

const meta = {
    title: 'Feed/Graduates/GraduatesTop',
    component: GraduatesTop,
    args: {
        graduates: SEVEN.slice(0, 1),
        title: 'Δοκιμή αποφοίτησης',
        media: ctx,
    },
    parameters: { layout: 'fullscreen' },
    decorators: [
        (Story) => (
            <Look>
                <Story />
            </Look>
        ),
    ],
} satisfies Meta<typeof GraduatesTop>;

export default meta;
type Story = StoryObj<typeof meta>;

// One graduate fills the top; the name, degree and university sit under the photo.
export const One: Story = {};

export const Two: Story = { args: { graduates: SEVEN.slice(0, 2) } };

export const Three: Story = { args: { graduates: SEVEN.slice(0, 3) } };

// Rows of two and three.
export const Five: Story = { args: { graduates: SEVEN.slice(0, 5) } };

export const Seven: Story = { args: { graduates: SEVEN } };

// The initials on the theme colour.
export const NoPhotos: Story = { args: { graduates: storyGraduates(3, false) } };

// Long names wrap between words, two lines at most, and stay inside their tiles.
export const LongNames: Story = { args: { graduates: LONG_NAMES } };

// A name of three lines in the row with the most space under the names: it ends in "…", with no third line below.
export const LongNamesOneRow: Story = {
    args: { graduates: [LONG_NAMES[0], { ...LONG_NAMES[1], name: 'Μαρία-Ελένη Παπαγεωργίου Δημητρίου' }, LONG_NAMES[2]] },
};

const onAdd = fn();

// The host's top before the first graduate.
export const EmptyHost: Story = {
    render: () => <GraduatesEmptyTop onAdd={onAdd} />,
};
