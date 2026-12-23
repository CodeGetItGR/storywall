import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { storyEvent, storyModules, storySession } from '@/.storybook/fixtures';
import { SetupStage } from '@/components/feed/setup/SetupStage';
import { useInvitationSetupPicture } from '@/hooks/useInvitationSetupPicture';
import { useInvitationSetupWizard } from '@/hooks/useInvitationSetupWizard';
import { readFeedLayout } from '@/lib/feedLayout';
import { everySection } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import en from '@/messages/en.json';
import { SignedOutEventProvider } from '@/providers/SignedOutEventProvider';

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

// The wizard on its last step, with RSVP the extra it is on.
function Stage({ event }: { event: ReturnType<typeof wedding> }) {
    const layout = readFeedLayout(null, event.theme, { promptText: '', sections: everySection(event, sectionCopy('en')) });
    const wizard = useInvitationSetupWizard({ event, layout, sessions: [main], account: null, canEditAccount: true, onClose: () => undefined });
    return <SetupStage picture={useInvitationSetupPicture({ ...wizard, step: 'extras', current: 'rsvp' })} />;
}

function setup(rsvpDeadline: string | null = null) {
    render(
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <NextIntlClientProvider locale="en" messages={en} timeZone="UTC">
                <SignedOutEventProvider>
                    <Stage event={wedding(rsvpDeadline)} />
                </SignedOutEventProvider>
            </NextIntlClientProvider>
        </QueryClientProvider>,
    );
}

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

it('says replies are closed once the date has passed', () => {
    setup('2020-06-01T12:00:00.000Z');
    expect(document.querySelector('.rsvp-closed')).toBeTruthy();
    expect(document.querySelector('form')).toBeNull();
});
