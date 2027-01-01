import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyHostMember, storyModules } from '@/.storybook/fixtures';
import { storyGraduates } from '@/.storybook/invitation';
import { goToSetupStep, mockSetup, pressSetup, SavedInvitation, setupEvent } from '@/.storybook/invitationSetup';
import { BAPTISM_THEME, type ReadyTheme } from '@/.storybook/readyInvitation';
import { waitForOpen } from '@/.storybook/waitForOpen';
import { InvitationSetup } from '@/components/feed/setup/InvitationSetup';
import type { EventDetailResponseDto } from '@/lib/api/types';
import { newFeedBlock } from '@/lib/feedLayout';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import type { Graduate, InvitationSection } from '@/lib/invitation/sections';

const MODULES = storyModules(['save_my_date', 'rsvp', 'posts', 'schedule']);
const BAPTISM = setupEvent({ eventType: 'BAPTISM', title: 'Αλέξανδρος', modules: MODULES });
const BIRTHDAY = setupEvent({ eventType: 'BIRTHDAY', title: 'Τα 30 της Μαρίας', modules: MODULES });
const BABY_SHOWER = setupEvent({ eventType: 'BABY_SHOWER', title: 'Baby shower της Άννας', modules: MODULES });
const GENDER_REVEAL = setupEvent({ eventType: 'GENDER_REVEAL', title: 'Αγόρι ή κορίτσι;', modules: MODULES });
const GRADUATION = setupEvent({ eventType: 'GRADUATION', title: 'Η αποφοίτηση της Μαρίας', modules: MODULES });

const BAPTISM_TEXTS = [
    { id: 'txt-1', body: 'Με χαρά σας προσκαλούμε στη βάπτιση του παιδιού μας.' },
    { id: 'txt-2', body: 'Βαφτίζομαι και σας θέλω όλους εκεί!' },
    { id: 'txt-3', body: 'Η χαρά μας θα είναι ακόμη μεγαλύτερη μαζί σας.' },
];

const MORE_GRADUATES = ['Σοφία', 'Δημήτρης', 'Κατερίνα', 'Παναγιώτης'].map((name, index) => ({
    id: `graduate-${index + 6}`,
    name,
    degree: 'Πτυχίο Φαρμακευτικής',
    university: 'ΑΠΘ',
}));

const graduatesOf = (graduates: Graduate[]): InvitationSection[] => {
    const cover = newFeedBlock('feedCover');
    return cover.type === 'feedCover' ? [{ ...cover, data: { ...cover.data, graduates } }] : [];
};

type StoryProps = { event: EventDetailResponseDto; theme: ReadyTheme | null; sections?: InvitationSection[]; onClose: () => void };

function SetupEventTypesStory({ event, theme, sections, onClose }: StoryProps) {
    return (
        <SavedInvitation event={event} theme={theme} sections={sections}>
            <InvitationSetup event={event} hasSwitch onClose={onClose} />
        </SavedInvitation>
    );
}

// The setup wizard where it differs from a wedding's. Only baptisms have themes; the others have their default look.
const meta = {
    title: 'Feed/Setup/EventTypes',
    component: SetupEventTypesStory,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { event: BAPTISM, member: storyHostMember } },
    args: { event: BAPTISM, theme: null, onClose: fn() },
    beforeEach({ msw, args }) {
        mockSetup(msw, args.event, args.event.sessions, args.theme, BAPTISM_TEXTS);
    },
    play: async () => {
        await waitForOpen('dialog');
    },
} satisfies Meta<typeof SetupEventTypesStory>;

export default meta;
type Story = StoryObj<typeof meta>;
type Copy = ReturnType<typeof copyFor>;

const at =
    (step: number): Story['play'] =>
    async ({ globals }) =>
        goToSetupStep(globals, step);
const openExtra =
    (tile: (copy: Copy) => string): Story['play'] =>
    async ({ globals }) => {
        await goToSetupStep(globals, 4);
        await pressSetup(tile(copyFor(globals)), 'checkbox');
    };
const sectionNames = (copy: Copy) => copy.InvitationEditor.sectionNames;

const baptism = { args: { event: BAPTISM, theme: BAPTISM_THEME }, parameters: { app: { event: BAPTISM, member: storyHostMember } } };
const birthday = { args: { event: BIRTHDAY }, parameters: { app: { event: BIRTHDAY, member: storyHostMember } } };
const babyShower = { args: { event: BABY_SHOWER }, parameters: { app: { event: BABY_SHOWER, member: storyHostMember } } };
const genderReveal = { args: { event: GENDER_REVEAL }, parameters: { app: { event: GENDER_REVEAL, member: storyHostMember } } };
const graduation = { parameters: { app: { event: GRADUATION, member: storyHostMember } } };

export const BaptismName: Story = { ...baptism };

// The baptism is at six, so a reception ticked just now starts at nine.
export const BaptismPlace: Story = {
    ...baptism,
    play: async ({ globals }) => {
        await goToSetupStep(globals, 1);
        await pressSetup(copyFor(globals).InvitationSetup.receptionAsk, 'checkbox');
    },
};

export const BaptismPhoto: Story = { ...baptism, play: at(2) };

export const BaptismText: Story = { ...baptism, play: at(3) };

export const BaptismExtras: Story = { ...baptism, play: at(4) };

export const BaptismContact: Story = { ...baptism, play: openExtra((copy) => sectionNames(copy).contact) };

export const BaptismParents: Story = { ...baptism, play: openExtra((copy) => sectionNames(copy).parentsPhoto) };

// Two of them, each with a bin.
export const BaptismGodparents: Story = {
    args: {
        ...baptism.args,
        sections: [
            {
                ...SAMPLE_SECTIONS.godparents,
                data: {
                    ...SAMPLE_SECTIONS.godparents.data,
                    godparents: [
                        { id: 'g1', name: 'Ελένη Παπαδοπούλου' },
                        { id: 'g2', name: 'Πέτρος Νικολάου' },
                    ],
                },
            },
        ],
    },
    parameters: baptism.parameters,
    play: openExtra((copy) => sectionNames(copy).godparents),
};

export const BirthdayName: Story = { ...birthday };

// One place, and no reception to ask about.
export const BirthdayPlace: Story = { ...birthday, play: at(1) };

export const BirthdayExtras: Story = { ...birthday, play: at(4) };

export const BabyShowerName: Story = { ...babyShower };

export const BabyShowerExtras: Story = { ...babyShower, play: at(4) };

export const GenderRevealName: Story = { ...genderReveal };

export const GraduationName: Story = { args: { event: GRADUATION }, ...graduation };

export const GraduationPlace: Story = { args: { event: GRADUATION }, ...graduation, play: at(1) };

// Nobody yet: one empty row.
export const GraduatesNone: Story = { args: { event: GRADUATION }, ...graduation, play: at(2) };

export const GraduatesOne: Story = { args: { event: GRADUATION, sections: graduatesOf(storyGraduates(1)) }, ...graduation, play: at(2) };

// One of four being changed.
export const GraduatesFour: Story = {
    args: { event: GRADUATION, sections: graduatesOf(storyGraduates(4)) },
    ...graduation,
    play: async ({ globals }) => {
        await goToSetupStep(globals, 2);
        await pressSetup(/Νίκος/);
    },
};

// As many as fit: no more can be added.
export const GraduatesTen: Story = {
    args: { event: GRADUATION, sections: graduatesOf([...storyGraduates(6), ...MORE_GRADUATES]) },
    ...graduation,
    play: at(2),
};
