import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, renderHook, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { storyEvent, storyModules, storySession } from '@/.storybook/fixtures';
import { SetupStage } from '@/components/feed/setup/SetupStage';
import { useInvitationSetupPicture } from '@/hooks/useInvitationSetupPicture';
import { useInvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import type { FeedLayoutDto } from '@/lib/api/types';
import { readFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, everySection } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import type { InvitationDocument } from '@/lib/invitation/document';
import { SAMPLE_THEME } from '@/lib/invitation/samples';
import en from '@/messages/en.json';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
vi.mock('@/hooks/useOverlayHistory', () => ({ useOverlayHistory: () => ({ requestClose: () => undefined }) }));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
// The tools' blocks read the signed-in host; only RSVP counts here.
vi.mock('@/hooks/useFeedModuleBlockPart', () => ({ useFeedModuleBlockPart: () => () => null }));
vi.mock('@/lib/api/client', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/lib/api/client')>();
    return { ...actual, api: { ...actual.api, get: vi.fn(async () => []) } };
});

const START = '2090-07-03T15:00:00.000Z';
const main = storySession({ startAt: START, title: 'Ceremony', rsvpEnabled: true });

const wedding = (rsvpDeadline: string | null) =>
    storyEvent({
        title: 'Eleni & Nikos',
        schedule: { ...storyEvent().schedule, startAt: START, endAt: null, coverageEndsAt: null, timezone: 'UTC', rsvpDeadline },
        modules: storyModules(['save_my_date', 'rsvp', 'schedule']),
        sessions: [main],
    });

// The saved invitation on a theme whose extra picture is dark, as the server sends it.
const slotTones = { top: { mean: 0.8, dark: 0.7, light: 0.9 }, content: { mean: 0.7, dark: 0.65, light: 0.75 }, extra: { mean: 0.1, dark: 0.08, light: 0.12 } };
const onTheme = (document: InvitationDocument): FeedLayoutDto => ({
    themeSlug: 'olive',
    revision: 1,
    document: { ...document, themeId: 'olive' },
    design: SAMPLE_THEME,
    imageUrls: {},
    slotTones,
    updatedAt: '2026-12-22T10:00:00Z',
});

// The wizard on its last step, with RSVP the extra it is on.
function usePicture(event: ReturnType<typeof wedding>, themed = false) {
    const start = readFeedLayout(null, event.theme, { promptText: '', sections: everySection(event, sectionCopy('en')) });
    const layout = themed ? readFeedLayout(onTheme(start.document), event.theme) : start;
    const wizard = useInvitationSetupWizard({
        event,
        layout,
        sessions: [main],
        account: null,
        canEditAccount: true,
        role: null,
        memberId: null,
        hasSwitch: true,
        onClose: () => undefined,
    });
    return useInvitationSetupPicture({ ...wizard, step: 'extras', current: 'rsvp' });
}

function Stage({ event }: { event: ReturnType<typeof wedding> }) {
    return <SetupStage picture={usePicture(event)} />;
}

function Providers({ children }: { children: ReactNode }) {
    const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
    return (
        <QueryClientProvider client={client}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                <SignedOutEventProvider>{children}</SignedOutEventProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

const setup = (rsvpDeadline: string | null = null) => render(<Stage event={wedding(rsvpDeadline)} />, { wrapper: Providers });

beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
            unobserve() {}
        },
    );
});
afterEach(cleanup);

it('draws the whole RSVP form as a guest sees it, with nothing to send and no word to the host', () => {
    setup('2090-06-01T12:00:00.000Z');
    expect(screen.getByText('Please reply by June 1')).toBeTruthy();
    expect(screen.getByText('Ceremony')).toBeTruthy();
    expect(document.querySelector('textarea[name="notes"]')).toBeTruthy();
    expect(document.querySelector<HTMLButtonElement>('.rsvp-btn')?.disabled).toBe(true);
    expect(screen.queryByText(en.RsvpPrompt.hostNote)).toBeNull();
});

it("keeps text readable on the theme's backgrounds from the server's tones", () => {
    const event = { ...wedding(null), createdAt: EVERY_SECTION_SINCE };
    const { result } = renderHook(() => usePicture(event, true), { wrapper: Providers });
    expect(result.current.view.ctx.themeLook?.slotTone).toEqual(slotTones);
});

it('says replies are closed once the date has passed', () => {
    setup('2020-06-01T12:00:00.000Z');
    expect(document.querySelector('.rsvp-closed')).toBeTruthy();
    expect(document.querySelector('form')).toBeNull();
});

// The rise's duration-700 alone would also slow the box's height. The browser then drops the scroll to the part the host is
// on, since the box is still too short for it. jsdom lays nothing out, so this reads the class.
it('grows to its full height at once, so it can scroll to the part the host is on', () => {
    setup();
    const box = screen.getByRole('region', { name: en.InvitationEditor.preview }).firstElementChild;
    expect(box?.classList).toContain('transition-none');
});
