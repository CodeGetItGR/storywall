import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ThemePreviewModal } from '@/components/event/create/wizard/theme/ThemePreviewModal';
import type { WizardThemePreviewState } from '@/hooks/useWizardThemePreview';
import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import { defaultFeedLayout } from '@/lib/feedLayout';
import { EVERY_SECTION_SINCE, starterSections } from '@/lib/feedStarterSections';
import { sectionCopy } from '@/lib/invitation/__fixtures__/sectionStart';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { WIZARD_PREVIEW_EVENT_ID, wizardPreviewEvent, wizardPreviewLayout } from '@/lib/wizardThemePreview';
import messages from '@/messages/en.json';

const preview = vi.hoisted(() => ({ state: { status: 'closed' } as WizardThemePreviewState, slugs: [] as (string | null)[] }));
vi.mock('@/hooks/useWizardThemePreview', () => ({
    useWizardThemePreview: (slug: string | null) => {
        preview.slugs.push(slug);
        return { state: preview.state };
    },
}));

// Only the integration test draws the real invitation; the rest stand it in.
const invitation = vi.hoisted(() => ({ real: false }));
vi.mock('@/components/event/create/wizard/theme/ThemePreviewInvitation', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@/components/event/create/wizard/theme/ThemePreviewInvitation')>();
    return {
        ThemePreviewInvitation: (props: Parameters<typeof actual.ThemePreviewInvitation>[0]) =>
            invitation.real ? <actual.ThemePreviewInvitation {...props} /> : <div data-testid="invitation" />,
    };
});

const server = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get: server.get },
}));
vi.mock('@/components/saveMyDate/invitation/invitationFonts', () => ({ INVITATION_FONT_CLASSES: '' }));
vi.mock('@/components/designs/playpenFont', () => ({ playpenSans: { variable: '' } }));
// Signed in, as the wizard's host is by the Theme step: the cover's event reads would run for a real id.
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isAuthenticated: true, user: null }) }));

function Providers({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
                {children}
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

function renderModal(slug: string | null, handlers: { onPick?: () => void; onClose?: () => void } = {}) {
    const onPick = vi.fn(handlers.onPick);
    const onClose = vi.fn(handlers.onClose);
    render(
        <Providers>
            <ThemePreviewModal slug={slug} name="Γάμος 002" fontFaces="" onPick={onPick} onClose={onClose} />
        </Providers>,
    );
    return { onPick, onClose };
}

vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    invitation.real = false;
    preview.state = { status: 'closed' };
    preview.slugs = [];
});

describe('ThemePreviewModal', () => {
    it("shows the theme's name and the loading state while the theme loads", () => {
        preview.state = { status: 'loading' };
        renderModal('gamos-002');
        expect(screen.getByRole('dialog', { name: 'Γάμος 002' })).toBeInTheDocument();
        expect(screen.getByRole('status')).toBeInTheDocument();
        expect(screen.queryByTestId('invitation')).toBeNull();
    });

    it("says the theme can't be shown, and Pick theme still picks it", () => {
        preview.state = { status: 'failed' };
        const { onPick } = renderModal('gamos-002');
        expect(screen.getByRole('alert')).toHaveTextContent("This theme can't be shown.");
        fireEvent.click(screen.getByRole('button', { name: 'Pick theme' }));
        expect(onPick).toHaveBeenCalledWith('gamos-002');
    });

    it('draws the invitation once the theme is ready', () => {
        preview.state = { status: 'ready', event: sampleEvent(), layout: wizardPreviewLayout(THEME_PUBLIC_DTO) };
        renderModal('gamos-002');
        expect(screen.getByTestId('invitation')).toBeInTheDocument();
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('closes with Close', async () => {
        preview.state = { status: 'loading' };
        const { onClose, onPick } = renderModal('gamos-002');
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(onPick).not.toHaveBeenCalled();
    });

    it('keeps drawing the last shown theme while it closes', () => {
        preview.state = { status: 'loading' };
        render(
            <Providers>
                <ThemePreviewModal slug={null} shownSlug="gamos-002" name="Γάμος 002" fontFaces="" onPick={vi.fn()} onClose={vi.fn()} />
            </Providers>,
        );
        expect(preview.slugs.at(-1)).toBe('gamos-002');
    });

    it('reads the open theme without a shown one', () => {
        preview.state = { status: 'loading' };
        renderModal('gamos-002');
        expect(preview.slugs.at(-1)).toBe('gamos-002');
    });

    it('draws nothing while no theme is previewed', () => {
        renderModal(null);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Pick theme' })).toBeNull();
    });

    it("draws the theme on the host's event as a guest sees it, asking the API nothing about the sample event", async () => {
        invitation.real = true;
        server.get.mockImplementation(() => Promise.resolve([]));
        preview.state = { status: 'ready', event: sampleEvent(), layout: sampleLayout() };
        renderModal('gamos-002');
        expect(await screen.findAllByRole('heading', { name: /Μαρία\s*&\s*Γιάννης/ })).not.toHaveLength(0);
        // The starting sections below the cover (the cover shows neither the date nor the places): Date, then Places.
        expect(screen.getAllByText(/2027/).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/Άγιος Δημήτριος/).length).toBeGreaterThan(0);
        expect(screen.getAllByText(new RegExp(SAMPLE_SECTIONS.locations.data.reception)).length).toBeGreaterThan(0);
        // No host tools.
        expect(screen.queryByRole('button', { name: /edit/i })).toBeNull();
        await waitFor(() => expect(server.get).toHaveBeenCalled());
        expect(server.get.mock.calls.map(([path]) => String(path)).filter((path) => path.includes(WIZARD_PREVIEW_EVENT_ID))).toEqual([]);
    });
});

// The theme on the starter layout a new wedding with Save my date gets, as the hook builds it.
function sampleLayout() {
    const starter = planStarterEvent({ id: WIZARD_PREVIEW_EVENT_ID, eventType: 'WEDDING', createdAt: EVERY_SECTION_SINCE }, ['save_my_date']);
    return wizardPreviewLayout(THEME_PUBLIC_DTO, defaultFeedLayout({ sections: starterSections(starter, sectionCopy('en')) }));
}

function sampleEvent() {
    return wizardPreviewEvent({
        eventType: 'WEDDING',
        title: 'Μαρία & Γιάννης',
        startAt: '2027-06-05T18:00',
        timezone: 'Europe/Athens',
        locationName: 'Άγιος Δημήτριος',
        locationAddress: 'Θεσσαλονίκη',
        labels: { ceremony: 'Ceremony', reception: 'Reception' },
        themeDocument: null,
    });
}
