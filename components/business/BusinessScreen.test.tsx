import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BusinessScreen } from '@/components/business/BusinessScreen';
import type { BusinessOverviewDto } from '@/lib/api/types';
import { businessEventTools, businessSections, businessServiceRows } from '@/lib/business';
import messages from '@/messages/en.json';

const page = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('@/hooks/useBusinessPage', () => ({ useBusinessPage: () => page.value }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { email: 'nikos@example.com' } }) }));
vi.mock('@/components/business/BusinessTrendChart', () => ({ BusinessTrendChart: () => null }));
vi.mock('@/components/vendors/BecomePartnerSheet', () => ({ BecomePartnerSheet: () => null }));
vi.mock('@/components/vendors/VendorProfileSheet', () => ({ VendorProfileSheet: () => <p>profile sheet</p> }));
vi.mock('next/navigation', () => ({ usePathname: () => '/business', useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));

const services = {
    visible: false,
    approved: false,
    isLoading: false,
    loadFailed: false,
    sizes: [],
    canAdd: true,
    needsProfile: false,
    profileLoading: false,
    editing: null,
    openNew: vi.fn(),
    openEdit: vi.fn(),
    close: vi.fn(),
    save: vi.fn(),
    isSaving: false,
    confirmDelete: false,
    requestDelete: vi.fn(),
    cancelDelete: vi.fn(),
    confirmRemove: vi.fn(),
    isDeleting: false,
    sectionError: null,
    sheetError: null,
};

const contact = {
    open: false,
    openSheet: vi.fn(),
    closeSheet: vi.fn(),
    topic: null,
    setTopic: vi.fn(),
    message: '',
    setMessage: vi.fn(),
    topicError: null,
    messageError: null,
    sendError: null,
    sent: false,
    isSending: false,
    submit: vi.fn(),
};

const MUSIC: BusinessOverviewDto = { partner: false, showPartnerPrompt: false, vendorType: 'MUSIC', totals: { events: 1, guests: 10, listTaps: 0 } };

const events = {
    events: [],
    isLoading: false,
    loadFailed: false,
    isEmpty: false,
    hasMore: false,
    isLoadingMore: false,
    loadMore: vi.fn(),
    retry: vi.fn(),
};

const inquiries = {
    inquiries: [] as Record<string, unknown>[],
    isLoading: false,
    loadFailed: false,
    hasMore: false,
    isLoadingMore: false,
    selected: null as Record<string, unknown> | null,
    isSaving: false,
    saveError: null,
    open: vi.fn(),
    close: vi.fn(),
    setDone: vi.fn(),
    loadMore: vi.fn(),
    retry: vi.fn(),
};

const NEW_INQUIRY = {
    id: 'i1',
    guestName: 'Eleni T.',
    eventTitle: 'Wedding',
    eventDate: '2027-06-12',
    phone: null,
    email: null,
    note: null,
    status: 'NEW',
    createdAt: '2026-11-20T10:00:00Z',
};

const openService = vi.fn();
const closeService = vi.fn();
const openProfile = vi.fn();
const retry = vi.fn();
const retryEarnings = vi.fn();
const becomePartner = { sheetOpen: false, openSheet: vi.fn(), closeSheet: vi.fn(), defaults: {}, search: '' };

// The page the hook would hand over for this overview, with the real rows and tools.
function pageFor(overview: BusinessOverviewDto, extra: Record<string, unknown> = {}) {
    const sections = businessSections(overview, null);
    const earnings = (extra.earnings as never) ?? { state: 'hidden' };
    const pageInquiries = (extra.inquiries as typeof inquiries) ?? inquiries;
    return {
        isLoading: false,
        notVendor: false,
        loadFailed: false,
        retry,
        overview,
        sections,
        profile: { businessName: 'DJ Nikos', logoUrl: null, vendorType: overview.vendorType },
        profileState: 'ready',
        retryProfile: vi.fn(),
        needsProfile: false,
        name: 'DJ Nikos' as string | null,
        earnings,
        retryEarnings,
        cardPreview: null,
        events,
        serviceRows: businessServiceRows(overview, {
            sections,
            hasNewInquiry: pageInquiries.inquiries.some((inquiry) => inquiry.status === 'NEW'),
            priceCount: 0,
            earnings,
        }),
        eventTools: businessEventTools(overview.vendorType),
        service: null,
        openService,
        closeService,
        inquiries,
        services,
        contact,
        becomePartner,
        profileOpen: false,
        openProfile,
        closeProfile: vi.fn(),
        ...extra,
    };
}

function renderScreen() {
    return render(
        <NextIntlClientProvider locale="en" messages={messages} timeZone="Europe/Athens">
            <BusinessScreen />
        </NextIntlClientProvider>,
    );
}

describe('BusinessScreen', () => {
    afterEach(() => {
        cleanup();
        vi.clearAllMocks();
    });

    it('tells an account that is no vendor what the page is for, inside the page', () => {
        page.value = { ...pageFor(MUSIC), overview: null, sections: null, notVendor: true };
        const { container } = renderScreen();
        expect(screen.getByRole('heading', { name: 'This page is for businesses' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Go to profile/ })).toHaveAttribute('href', '/profile');
        expect(container.querySelector('main')).toBeNull();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('offers a retry when the page fails to load, inside the page', () => {
        page.value = { ...pageFor(MUSIC), overview: null, sections: null, loadFailed: true };
        const { container } = renderScreen();
        expect(screen.getByRole('heading', { name: "Couldn't load this page" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /Try again/ }));
        expect(retry).toHaveBeenCalled();
        expect(container.querySelector('main')).toBeNull();
        expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('shows the header, events, tools in each event, services and contact', () => {
        page.value = pageFor(MUSIC);
        renderScreen();
        expect(screen.getByRole('heading', { name: 'My business' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /DJ Nikos/ })).toHaveAccessibleDescription('Edit');
        expect(screen.getByRole('heading', { name: 'Your events' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'In each event' })).toBeInTheDocument();
        expect(screen.getByText('Live requests')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Your services' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Contact us/ })).toBeInTheDocument();
    });

    it('leaves out the tools heading for a type with no tools in an event', () => {
        page.value = pageFor({ ...MUSIC, vendorType: 'OTHER' });
        renderScreen();
        expect(screen.queryByRole('heading', { name: 'In each event' })).not.toBeInTheDocument();
    });

    it('lists print prices only for photographers', () => {
        page.value = pageFor(MUSIC);
        renderScreen();
        expect(screen.queryByText('Print prices')).not.toBeInTheDocument();
        cleanup();
        page.value = pageFor({ ...MUSIC, vendorType: 'PHOTOGRAPHER' });
        renderScreen();
        expect(screen.getByRole('button', { name: /Print prices/ })).toBeInTheDocument();
    });

    it('opens a service in its own sheet from its row', () => {
        page.value = pageFor(MUSIC);
        renderScreen();
        fireEvent.click(screen.getByRole('button', { name: /Full reach report/ }));
        expect(openService).toHaveBeenCalledWith('reach');
    });

    it('marks what is not out yet, with nothing to open', () => {
        page.value = pageFor(MUSIC);
        renderScreen();
        expect(screen.getAllByText('Coming soon')).toHaveLength(2);
        expect(screen.queryByRole('button', { name: /Event packs/ })).not.toBeInTheDocument();
    });

    it('shows a non-partner what they can use first, then the partner services under a locked heading', () => {
        page.value = pageFor({ ...MUSIC, showPartnerPrompt: true });
        renderScreen();
        const partnerList = screen.getByRole('list', { name: 'For partners' });
        expect(within(partnerList).getByRole('button', { name: /Guest inquiries/ })).toBeInTheDocument();
        expect(within(partnerList).queryByText('For partners')).not.toBeInTheDocument();
        const order = screen.getAllByRole('button', { name: /Full reach report|Guest inquiries/ }).map((button) => button.textContent);
        expect(order[0]).toMatch(/Full reach report/);
        expect(screen.getByRole('heading', { name: 'For partners' })).toBeInTheDocument();
    });

    it('shows a partner no locked heading', () => {
        page.value = pageFor({ ...MUSIC, partner: true });
        renderScreen();
        expect(screen.queryByRole('heading', { name: 'For partners' })).not.toBeInTheDocument();
    });

    it('shows "Become a partner" only when the server says so, and lets a partner perk open it', () => {
        page.value = pageFor(MUSIC);
        renderScreen();
        expect(screen.queryByRole('button', { name: 'Become a partner' })).not.toBeInTheDocument();
        cleanup();

        page.value = pageFor({ ...MUSIC, showPartnerPrompt: true });
        renderScreen();
        fireEvent.click(screen.getByRole('button', { name: 'Become a partner' }));
        fireEvent.click(screen.getByRole('button', { name: /A discount for your clients/ }));
        expect(becomePartner.openSheet).toHaveBeenCalledTimes(2);
        expect(openService).not.toHaveBeenCalled();
    });

    it('shows a partner their new inquiry and what they are owed on the rows', () => {
        page.value = pageFor(
            { ...MUSIC, partner: true },
            {
                inquiries: { ...inquiries, inquiries: [NEW_INQUIRY] },
                earnings: { state: 'ready', balances: [{ currency: 'EUR', earnedMinor: 5000, paidMinor: 0, owedMinor: 5000 }], tierProgress: null },
            },
        );
        renderScreen();
        expect(screen.getByRole('button', { name: /Guest inquiries/ })).toHaveTextContent('New');
        expect(screen.getByRole('button', { name: /A discount for your clients/ })).toHaveTextContent('€50');
        expect(screen.getByText('Partner')).toBeInTheDocument();
    });

    it('shows a partner their guest inquiries in the sheet, and opens one', () => {
        page.value = pageFor({ ...MUSIC, partner: true }, { service: 'inquiries', inquiries: { ...inquiries, inquiries: [NEW_INQUIRY] } });
        renderScreen();
        const sheet = screen.getByRole('dialog', { name: 'Guest inquiries' });
        fireEvent.click(within(sheet).getByText('Eleni T.'));
        expect(inquiries.open).toHaveBeenCalled();
    });

    it('opens the inquiry sheet over the list', () => {
        page.value = pageFor(
            { ...MUSIC, partner: true },
            { service: 'inquiries', inquiries: { ...inquiries, inquiries: [NEW_INQUIRY], selected: NEW_INQUIRY } },
        );
        renderScreen();
        expect(screen.getAllByRole('dialog', { hidden: true })).toHaveLength(2);
    });

    it('shows a non-partner the locked sample of guest inquiries in the sheet', () => {
        page.value = pageFor(MUSIC, { service: 'inquiries' });
        renderScreen();
        expect(within(screen.getByRole('dialog', { name: 'Guest inquiries' })).getByText('Nikos K.')).toBeInTheDocument();
    });

    it('shows a retry in the discount sheet when the partner data failed', () => {
        page.value = pageFor({ ...MUSIC, partner: true }, { service: 'discount', earnings: { state: 'failed' } });
        renderScreen();
        expect(screen.getByText("Couldn't load your earnings.")).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
        expect(retryEarnings).toHaveBeenCalled();
    });

    it('keeps the header row off while the profile loads, and shows no setup card yet', () => {
        page.value = pageFor(MUSIC, { profile: null, name: null, profileState: 'loading' });
        renderScreen();
        expect(screen.getByRole('button', { name: /Your business/ })).toBeDisabled();
        expect(screen.queryByRole('heading', { name: 'Set up your business profile' })).not.toBeInTheDocument();
    });

    it('offers to set up a missing profile, and opens the details sheet', () => {
        page.value = pageFor(MUSIC, { profile: null, name: null, needsProfile: true });
        renderScreen();
        expect(screen.getByRole('heading', { name: 'Set up your business profile' })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Set up' }));
        expect(openProfile).toHaveBeenCalled();
    });

    it('opens the details sheet from the header row', () => {
        page.value = pageFor(MUSIC);
        renderScreen();
        expect(screen.queryByRole('heading', { name: 'Set up your business profile' })).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /DJ Nikos/ }));
        expect(openProfile).toHaveBeenCalled();
    });
});
