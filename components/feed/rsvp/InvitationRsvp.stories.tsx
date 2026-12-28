import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { delay, http, HttpResponse } from 'msw';
import { useLocale } from 'next-intl';
import type { ReactNode } from 'react';
import { userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { STORY_GUEST_MEMBER_ID, storyEvent, storyHostMember, storyModules } from '@/.storybook/fixtures';
import { BAPTISM_THEME, DARK_THEME, LIGHT_THEME, ReadyPage, type ReadyPageProps, type ReadyTheme, readyWedding } from '@/.storybook/readyInvitation';
import { InvitationRsvpPicture } from '@/components/feed/rsvp/InvitationRsvpPicture';
import { MemberInvitationRsvp } from '@/components/feed/rsvp/MemberInvitationRsvp';
import { PublicInvitationRsvp } from '@/components/feed/rsvp/PublicInvitationRsvp';
import type { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';
import type { EventDetailResponseDto, RsvpResponseDto } from '@/lib/api/types';
import { INVITATION_LABELS } from '@/lib/invitation/labels';

type ThemedProps = {
    theme: ReadyTheme | null;
    // An event from before the finished look: the section sits on the theme's page, not on its own background.
    older?: ReadyPageProps['older'];
    children: ReactNode;
};

const page = readyWedding();

// The section where a new event's invitation draws it: on the background its real theme gives it. Without a theme, on its own.
function Themed({ theme, older, children }: ThemedProps) {
    if (!theme) return <div className="mx-auto max-w-2xl">{children}</div>;
    return <ReadyPage theme={theme} event={page} older={older} only="feedRsvp" rsvp={children} />;
}

// The reply-by date is two weeks after the stories' clock.
const event = storyEvent({ modules: storyModules(['posts', 'rsvp', 'schedule', 'save_my_date']) });
const asked: EventDetailResponseDto = { ...event, schedule: { ...event.schedule, rsvpDeadline: '2026-07-01T20:59:00Z' } };
const noSessions: EventDetailResponseDto = { ...asked, sessions: [] };

const attending: RsvpResponseDto = {
    id: 'rsvp-story',
    eventMemberId: STORY_GUEST_MEMBER_ID,
    attendanceStatus: 'ATTENDING',
    phone: null,
    adultCount: 2,
    childCount: 1,
    notes: 'One of us is vegetarian.',
    submittedAt: '2026-06-10T10:00:00Z',
    updatedAt: '2026-06-10T10:00:00Z',
};

const guest = (rsvpId: string | null, closed = false, of = asked) => (
    <MemberInvitationRsvp event={of} memberId={STORY_GUEST_MEMBER_ID} rsvpId={rsvpId} closed={closed} />
);

// The saved answer comes from a mocked request, which can take over a second on a busy machine.
const SLOW = { timeout: 10_000 };
const changeButton = (canvasElement: HTMLElement, globals: Parameters<typeof copyFor>[0]) =>
    within(canvasElement).findByRole('button', { name: copyFor(globals).RsvpPrompt.changeAnswer }, SLOW);

type PublicRsvp = ReturnType<typeof usePublicFeedRsvp>;

const publicRsvp = (over: Partial<PublicRsvp>): Omit<PublicRsvp, 'labels'> => ({
    view: 'form',
    deadline: asked.schedule.rsvpDeadline ?? null,
    sessions: [],
    send: async () => ({ ok: true }),
    keep: () => {},
    answered: null,
    opened: null,
    answer: () => undefined,
    close: () => undefined,
    markSent: () => undefined,
    ...over,
});

// In the story's language, as the page passes it.
function SignedOutRsvp({ over = {} }: { over?: Partial<PublicRsvp> }) {
    const labels = INVITATION_LABELS[useLocale() === 'en' ? 'en' : 'el'];
    return <PublicInvitationRsvp rsvp={{ ...publicRsvp(over), labels }} timezone="Europe/Athens" />;
}

const meta = {
    title: 'Feed/Rsvp/InvitationRsvp',
    component: Themed,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { event: asked } },
    args: { theme: LIGHT_THEME, children: guest(null) },
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/rsvps/rsvp-story', () => HttpResponse.json(attending)),
            http.get('*/api/rsvps/rsvp-story/session-responses', () =>
                HttpResponse.json([
                    { id: 'a1', rsvpId: 'rsvp-story', eventSessionId: 'ses-main', isAttending: true, createdAt: '2026-06-10T10:00:00Z' },
                    { id: 'a2', rsvpId: 'rsvp-story', eventSessionId: 'ses-party', isAttending: false, createdAt: '2026-06-10T10:00:00Z' },
                ]),
            ),
        );
    },
} satisfies Meta<typeof Themed>;

export default meta;
type Story = StoryObj<typeof meta>;

// A signed-in guest who has to reply: no name, phone or email to type.
export const Guest: Story = {};
// Γάμος 005 is dark, but its RSVP is on its cream band.
export const GuestDarkTheme: Story = { args: { theme: DARK_THEME } };
// On an older event it is on 005's dark page, in light text.
export const GuestDarkPage: Story = { args: { theme: DARK_THEME, older: 'saved' } };
// Κύκνος: pink on white.
export const GuestBaptism: Story = { args: { theme: BAPTISM_THEME } };

// On an event with no theme: the app's own colours.
export const GuestNoTheme: Story = { args: { theme: null, children: guest(null, false, noSessions) } };

// A guest who replied: their answer, and the way to change it.
export const Answered: Story = {
    args: { children: guest('rsvp-story') },
    play: async ({ canvasElement, globals }) => {
        await changeButton(canvasElement, globals);
    },
};
export const AnsweredDarkTheme: Story = { ...Answered, args: { theme: DARK_THEME, children: guest('rsvp-story') } };

export const AnsweredNo: Story = {
    ...Answered,
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/rsvps/rsvp-story', () => HttpResponse.json({ ...attending, attendanceStatus: 'DECLINED', adultCount: 0, childCount: 0 })),
        );
    },
};

// Changing it: the form, filled in with the answer.
export const Changing: Story = {
    args: { children: guest('rsvp-story') },
    play: async ({ canvasElement, globals }) => {
        await userEvent.click(await changeButton(canvasElement, globals));
        await within(canvasElement).findByRole('button', { name: copyFor(globals).RsvpPrompt.cancel }, SLOW);
    },
};

// Replies closed: the answer stays with no way to change it, and a guest without one is told.
export const AnsweredClosed: Story = {
    args: { children: guest('rsvp-story', true) },
    play: async ({ canvasElement, globals }) => {
        await within(canvasElement).findByText(INVITATION_LABELS[globals.locale === 'en' ? 'en' : 'el'].rsvpYes, {}, SLOW);
    },
};
export const Closed: Story = { args: { children: <InvitationRsvpPicture event={asked} closed /> } };

// The saved answer on its way: its place is kept.
export const Loading: Story = {
    tags: ['visual-skip'],
    args: { children: guest('rsvp-story') },
    beforeEach({ msw }) {
        msw.use(
            http.get('*/api/rsvps/rsvp-story', async () => {
                await delay('infinite');
                return HttpResponse.json(attending);
            }),
        );
    },
};

// A host: the same form, which can't be sent, and why.
export const Host: Story = {
    args: { children: <InvitationRsvpPicture event={asked} note /> },
    parameters: { app: { event: asked, member: storyHostMember } },
};
export const HostDarkTheme: Story = { ...Host, args: { theme: DARK_THEME, children: <InvitationRsvpPicture event={asked} note /> } };

// A guest without an account: who they are is asked too. Their answer can't be changed here.
export const SignedOut: Story = {
    args: { children: <SignedOutRsvp /> },
    parameters: { app: { user: null, event: null } },
};
export const SignedOutAnswered: Story = {
    args: {
        children: <SignedOutRsvp over={{ view: 'answer', answered: { attending: true, adultCount: 2, childCount: 0, sessionAnswers: [] } }} />,
    },
    parameters: { app: { user: null, event: null } },
};
