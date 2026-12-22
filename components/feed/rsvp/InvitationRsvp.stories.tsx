import '@/components/event/feedBackdrop.css';

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { delay, http, HttpResponse } from 'msw';
import type { CSSProperties, ReactNode } from 'react';
import { userEvent, within } from 'storybook/test';

import { withAppContext } from '@/.storybook/appContext';
import { copyFor } from '@/.storybook/copy';
import { STORY_GUEST_MEMBER_ID, storyEvent, storyHostMember, storyModules } from '@/.storybook/fixtures';
import { STORY_THEME } from '@/.storybook/invitation';
import { stagingSlot, stagingThemeMedia, WEDDING_001_THEME } from '@/.storybook/stagingThemes';
import { FeedLookTop } from '@/components/feed/layout/FeedLookTop';
import { InvitationRsvpPicture } from '@/components/feed/rsvp/InvitationRsvpPicture';
import { MemberInvitationRsvp } from '@/components/feed/rsvp/MemberInvitationRsvp';
import { PublicInvitationRsvp } from '@/components/feed/rsvp/PublicInvitationRsvp';
import type { usePublicFeedRsvp } from '@/hooks/usePublicFeedRsvp';
import type { EventDetailResponseDto, RsvpResponseDto } from '@/lib/api/types';
import { defaultFeedLayout, feedFrame } from '@/lib/feedLayout';
import { feedBackdropClassName, feedBackdropStyle, feedBackdropSurface, feedPageBackdrop } from '@/lib/feedPageBackdrop';
import { INVITATION_LABELS } from '@/lib/invitation/labels';
import { buildRenderContext, onPageBackdrop } from '@/lib/invitation/render';
import type { ThemeDesign } from '@/lib/invitation/theme';

// Staging themes, their pictures running down the page: Γάμος 001's cream florals, and a dark one with light text.
const LIGHT: ThemeDesign = {
    ...WEDDING_001_THEME,
    backgrounds: { ...WEDDING_001_THEME.backgrounds, content: { ...stagingSlot('wedding-001-content', 'repeat'), stableRepeat: true } },
};
const DARK: ThemeDesign = {
    ...STORY_THEME,
    colors: { ...STORY_THEME.colors, secondary: '#2F2B2D' },
    backgrounds: { ...STORY_THEME.backgrounds, content: { ...stagingSlot('wedding-005-content', 'repeat'), stableRepeat: true } },
};
const DARK_TONE = { mean: 0.12, dark: 0.11, light: 0.15 };

type ThemedProps = { theme: ThemeDesign | null; children: ReactNode };

// The section where the invitation draws it: on the theme's page, inside the feed's look. Without a theme, on its own.
function Themed({ theme, children }: ThemedProps) {
    if (!theme) return <div className="mx-auto max-w-2xl">{children}</div>;
    const base = defaultFeedLayout();
    const document = { ...base, themeId: 'story-theme', sections: base.sections.filter((section) => section.type === 'feedRsvp') };
    const backdrop = feedPageBackdrop(document, theme, stagingThemeMedia, theme === DARK ? DARK_TONE : undefined);
    const plain = buildRenderContext(document, theme, stagingThemeMedia);
    const ctx = {
        ...(backdrop ? onPageBackdrop(plain, feedBackdropSurface(backdrop)) : plain),
        labels: INVITATION_LABELS.en,
        ownBackgrounds: true,
    };
    return (
        <div className={`${feedBackdropClassName(backdrop)} mx-auto max-w-2xl`} style={feedBackdropStyle(backdrop) as CSSProperties}>
            <div className="feed-backdrop-content">
                <FeedLookTop
                    view={{
                        look: true,
                        lang: 'en',
                        fontFaces: '',
                        ctx,
                        themeId: document.themeId,
                        sections: document.sections,
                        frame: feedFrame(document, { ended: false, rsvpMoves: true }),
                        drawsMiddle: true,
                        rsvpMoves: true,
                        pageBackground: null,
                        backdrop,
                    }}
                    mode="invitation"
                    cover={null}
                    stories={null}
                    rsvp={children}
                />
            </div>
        </div>
    );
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

const publicRsvp = (over: Partial<ReturnType<typeof usePublicFeedRsvp>>): ReturnType<typeof usePublicFeedRsvp> => ({
    view: 'form',
    deadline: asked.schedule.rsvpDeadline ?? null,
    labels: INVITATION_LABELS.en,
    sessions: [],
    send: async () => ({ ok: true }),
    answered: null,
    opened: null,
    answer: () => undefined,
    close: () => undefined,
    markSent: () => undefined,
    ...over,
});

const meta = {
    title: 'Feed/Rsvp/InvitationRsvp',
    component: Themed,
    decorators: [withAppContext],
    parameters: { layout: 'fullscreen', app: { event: asked } },
    args: { theme: LIGHT, children: guest(null) },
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
export const GuestDarkTheme: Story = { args: { theme: DARK } };

// On an event with no theme: the app's own colours.
export const GuestNoTheme: Story = { args: { theme: null, children: guest(null, false, noSessions) } };

// A guest who replied: their answer, and the way to change it.
export const Answered: Story = { args: { children: guest('rsvp-story') } };
export const AnsweredDarkTheme: Story = { args: { theme: DARK, children: guest('rsvp-story') } };

export const AnsweredNo: Story = {
    args: { children: guest('rsvp-story') },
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
        await userEvent.click(await within(canvasElement).findByRole('button', { name: copyFor(globals).RsvpPrompt.changeAnswer }));
        await within(canvasElement).findByRole('button', { name: copyFor(globals).RsvpPrompt.cancel });
    },
};

// Replies closed: the answer stays with no way to change it, and a guest without one is told.
export const AnsweredClosed: Story = { args: { children: guest('rsvp-story', true) } };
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
export const HostDarkTheme: Story = { ...Host, args: { theme: DARK, children: <InvitationRsvpPicture event={asked} note /> } };

// A guest without an account: who they are is asked too. Their answer can't be changed here.
export const SignedOut: Story = {
    args: { children: <PublicInvitationRsvp rsvp={publicRsvp({})} timezone="Europe/Athens" /> },
    parameters: { app: { user: null, event: null } },
};
export const SignedOutAnswered: Story = {
    args: {
        children: (
            <PublicInvitationRsvp
                rsvp={publicRsvp({ view: 'answer', answered: { attending: true, adultCount: 2, childCount: 0, sessionAnswers: [] } })}
                timezone="Europe/Athens"
            />
        ),
    },
    parameters: { app: { user: null, event: null } },
};
