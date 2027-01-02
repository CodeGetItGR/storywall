import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw';
import { expect, fn, screen, waitFor } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { storyHostMember, storyModules } from '@/.storybook/fixtures';
import { goToSetupStep, mockSetup, pressSetup, SavedInvitation, setupEvent, SLOW } from '@/.storybook/invitationSetup';
import { InvitationSetup } from '@/components/feed/setup/InvitationSetup';
import type { EventDetailResponseDto, MemberRoleOptionDto, MemberRoleOptionsDto } from '@/lib/api/types';
import { MODE_SWITCH_TIP_SEEN_KEY } from '@/lib/feedMode';

const modules = storyModules(['save_my_date', 'rsvp', 'posts', 'member_roles']);
const EVENT = setupEvent({ modules });
const GRADUATION = setupEvent({ eventType: 'GRADUATION', title: 'Η αποφοίτηση της Μαρίας', modules });
const partnerBrandingPrompt = { displayName: 'Aegean Weddings', noticeVersion: 'v1' };
const WITH_PARTNER = setupEvent({ partnerBrandingPrompt });

const role = (roleKey: string, el: string, en: string, more: Partial<MemberRoleOptionDto> = {}): MemberRoleOptionDto => ({
    roleKey,
    label: { el, en },
    emoji: null,
    maxHolders: null,
    holders: 0,
    available: true,
    ...more,
});

// Every role production has for a wedding, the longest list there is.
const WEDDING_ROLES: MemberRoleOptionsDto = {
    allowCustom: false,
    customLocked: false,
    roles: [
        role('GROOM', 'Γαμπρός', 'Groom', { maxHolders: 1, holders: 1, available: false }),
        role('BRIDE', 'Νύφη', 'Bride', { maxHolders: 1 }),
        role('BEST_MAN', 'Κουμπάρος', 'Best man', { maxHolders: 3 }),
        role('MAID_OF_HONOUR', 'Κουμπάρα', 'Maid of honour', { maxHolders: 3 }),
        role('BRIDE_FAMILY', 'Γονείς νύφης', "Bride's family", { maxHolders: 2 }),
        role('GROOM_FAMILY', 'Γονείς γαμπρού', "Groom's family", { maxHolders: 2 }),
        role('RELATIVES', 'Συγγενείς', 'Relatives'),
        role('BEST_FRIEND', 'Κολλητός / Κολλητή', 'Best Friend'),
        role('FRIEND', 'Φίλος / Φίλη', 'Friend'),
        role('GROOMSMAN', 'Παράνυμφος', 'Groomsman'),
        role('COLLEAGUE', 'Συνάδελφος', 'Colleague'),
        role('BRIDESMAID', 'Παράνυμφος', 'Bridesmaid'),
    ],
};

const GRADUATION_ROLES: MemberRoleOptionsDto = {
    allowCustom: true,
    customLocked: false,
    roles: [
        role('GRADUATE', 'Απόφοιτος / Απόφοιτη', 'Graduate', { emoji: '🎓' }),
        role('FAMILY', 'Οικογένεια', 'Family', { emoji: '🏡' }),
        role('FRIEND', 'Φίλος / Φίλη', 'Friend', { emoji: '🥂' }),
        role('FELLOW_STUDENT', 'Συμφοιτητής / Συμφοιτήτρια', 'Fellow student', { emoji: '📚' }),
        role('PROFESSOR', 'Καθηγητής / Καθηγήτρια', 'Professor', { emoji: '🍎' }),
    ],
};

type StoryProps = {
    event: EventDetailResponseDto;
    // null: they can't be loaded.
    roles: MemberRoleOptionsDto | null;
    onClose: () => void;
};

function SetupQuestionsStory({ event, onClose }: StoryProps) {
    return (
        <SavedInvitation event={event}>
            <InvitationSetup event={event} hasSwitch onClose={onClose} />
        </SavedInvitation>
    );
}

// What the setup wizard asks besides the invitation: the host's role first, the event's partner last, and its last screen.
const meta = {
    title: 'Feed/Setup/Questions',
    component: SetupQuestionsStory,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { event: EVENT, member: storyHostMember } },
    args: { event: EVENT, roles: WEDDING_ROLES, onClose: fn() },
    beforeEach({ msw, args }) {
        mockSetup(msw, args.event, args.event.sessions);
        msw.use(
            http.get('*/api/events/:id/member-roles', () =>
                args.roles ? HttpResponse.json(args.roles) : HttpResponse.json({ status: 500 }, { status: 500 }),
            ),
        );
    },
} satisfies Meta<typeof SetupQuestionsStory>;

export default meta;
type Story = StoryObj<typeof meta>;

const graduation = { args: { event: GRADUATION, roles: GRADUATION_ROLES }, parameters: { app: { event: GRADUATION, member: storyHostMember } } };

// A wedding's twelve roles, one of them taken.
export const Role: Story = {
    play: async ({ globals }) => {
        const bride = WEDDING_ROLES.roles[1].label[globals.locale === 'el' ? 'el' : 'en'];
        await pressSetup(bride, 'radio');
    },
};

// Where hosts may write their own.
export const RoleOwnWords: Story = {
    ...graduation,
    play: async ({ globals }) => {
        const copy = copyFor(globals).MemberRoles;
        await pressSetup(copy.other, 'radio');
        await screen.findByRole('textbox', { name: copy.otherPlaceholder }, SLOW);
    },
};

export const RolesNotLoaded: Story = {
    args: { roles: null },
    play: async ({ globals }) => {
        await screen.findByRole('button', { name: copyFor(globals).MemberRoles.loadFailed }, SLOW);
    },
};

// The event's partner, once the invitation is done.
export const Partner: Story = {
    args: { event: WITH_PARTNER },
    parameters: { app: { event: WITH_PARTNER, member: storyHostMember } },
    play: async ({ globals }) => {
        await goToSetupStep(globals, 5);
        await screen.findByRole('radio', { name: copyFor(globals).PartnerBrandingPrompt.accept }, SLOW);
    },
};

// The last screen for a host who hasn't been told about the switch yet.
export const ReadyWithTip: Story = {
    args: { event: setupEvent() },
    parameters: { app: { event: setupEvent(), member: storyHostMember } },
    beforeEach() {
        // Every story starts with the tip seen (.storybook/preview.tsx).
        localStorage.removeItem(MODE_SWITCH_TIP_SEEN_KEY);
    },
    play: async ({ globals }) => {
        const copy = copyFor(globals);
        await goToSetupStep(globals, 5);
        await screen.findByText(copy.FeedLayout.modeSwitchTip.body, {}, SLOW);
        await waitFor(() => expect(screen.getByRole('button', { name: copy.InvitationSetup.see })).toHaveFocus(), SLOW);
    },
};
