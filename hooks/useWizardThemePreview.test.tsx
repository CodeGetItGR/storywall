import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useWizardThemePreview } from '@/hooks/useWizardThemePreview';
import { planStarterEvent } from '@/lib/createEventSaveMyDateTheme';
import { starterSections } from '@/lib/feedStarterSections';
import { THEME_PUBLIC_DTO } from '@/lib/invitation/__fixtures__/themePublicDto';
import { SAMPLE_SECTIONS } from '@/lib/invitation/samples';
import { WIZARD_PREVIEW_EVENT_ID } from '@/lib/wizardThemePreview';
import messages from '@/messages/en.json';

const server = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/api/client')>()),
    api: { get: server.get },
}));

const FORM = {
    title: 'Μαρία & Γιάννης',
    startAt: '2027-06-05T18:00',
    timezone: 'Europe/Athens',
    locationName: 'Άγιος Δημήτριος',
    locationAddress: 'Θεσσαλονίκη',
    asksDate: true,
    asksVenue: true,
    selectedEventType: 'WEDDING',
    selectedPlan: { moduleKeys: ['save_my_date'] },
};
const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));

function wrapper({ children }: { children: ReactNode }) {
    return (
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
            <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
                {children}
            </NextIntlClientProvider>
        </QueryClientProvider>
    );
}

function preview(slug: string | null, values: Record<string, unknown> = {}) {
    form.current = { ...FORM, ...values };
    return renderHook(() => useWizardThemePreview(slug), { wrapper });
}

afterEach(() => vi.clearAllMocks());

describe('useWizardThemePreview', () => {
    it('is closed without a theme, and loads nothing', () => {
        const { result } = preview(null);
        expect(result.current.state).toEqual({ status: 'closed' });
        expect(server.get).not.toHaveBeenCalled();
    });

    it("loads the theme, then draws it on the host's event with the starter sections", async () => {
        server.get.mockResolvedValue(THEME_PUBLIC_DTO);
        const { result } = preview(THEME_PUBLIC_DTO.slug);
        expect(result.current.state.status).toBe('loading');
        await waitFor(() => expect(result.current.state.status).toBe('ready'));
        expect(server.get).toHaveBeenCalledWith(`/api/invitation-themes/${THEME_PUBLIC_DTO.slug}`);
        const { state } = result.current;
        if (state.status !== 'ready') throw new Error('not ready');
        expect(state.event.id).toBe(WIZARD_PREVIEW_EVENT_ID);
        expect(state.event.title).toBe('Μαρία & Γιάννης');
        expect(state.event.location.name).toBe('Άγιος Δημήτριος');
        expect(state.event.sessions?.map((session) => session.title)).toEqual(['Ceremony', 'Reception']);
        expect(state.layout.themeSlug).toBe(THEME_PUBLIC_DTO.slug);
        expect(state.layout.document.sections.map((section) => section.type)).toContain('locations');
    });

    it('starts from the sections an event created now gets', async () => {
        server.get.mockResolvedValue(THEME_PUBLIC_DTO);
        const { result } = preview(THEME_PUBLIC_DTO.slug);
        await waitFor(() => expect(result.current.state.status).toBe('ready'));
        const { state } = result.current;
        if (state.status !== 'ready') throw new Error('not ready');
        const now = planStarterEvent({ id: 'e1', eventType: 'WEDDING', createdAt: new Date().toISOString() }, ['save_my_date']);
        const expected = starterSections(now, (type) => type).map((section) => section.type);
        const shown = state.layout.document.sections.map((section) => section.type);
        expect(shown).toEqual(expect.arrayContaining(expected));
        // The setup guide asks about these.
        expect(shown).not.toContain('gallery');
    });

    it("keeps the host's date with the sample place when the plan asks for the date only", async () => {
        server.get.mockResolvedValue(THEME_PUBLIC_DTO);
        const { result } = preview(THEME_PUBLIC_DTO.slug, { asksVenue: false });
        await waitFor(() => expect(result.current.state.status).toBe('ready'));
        const { state } = result.current;
        if (state.status !== 'ready') throw new Error('not ready');
        expect(state.event.schedule.startAt).toBe(new Date('2027-06-05T18:00').toISOString());
        expect(state.event.location.name).toBe(SAMPLE_SECTIONS.locations.data.ceremony);
    });

    it('uses the sample place when the plan asks for no date or place', async () => {
        server.get.mockResolvedValue(THEME_PUBLIC_DTO);
        const { result } = preview(THEME_PUBLIC_DTO.slug, { asksDate: false, asksVenue: false });
        await waitFor(() => expect(result.current.state.status).toBe('ready'));
        const { state } = result.current;
        if (state.status !== 'ready') throw new Error('not ready');
        expect(state.event.location.name).toBe(SAMPLE_SECTIONS.locations.data.ceremony);
    });

    it('fails when the theme does not load', async () => {
        server.get.mockRejectedValue(new Error('down'));
        const { result } = preview(THEME_PUBLIC_DTO.slug);
        await waitFor(() => expect(result.current.state).toEqual({ status: 'failed' }));
    });

    it("fails when the theme's design can't be read", async () => {
        server.get.mockResolvedValue({ ...THEME_PUBLIC_DTO, design: { nope: true } });
        const { result } = preview(THEME_PUBLIC_DTO.slug);
        await waitFor(() => expect(result.current.state).toEqual({ status: 'failed' }));
    });
});
