import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PlansSheet } from '@/components/event/create/wizard/plan/PlansSheet';
import { COMBINATION_PLANS, eventPlan, eventPlanOptions, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { PlanTierResponseDto } from '@/lib/api/types';

const params = vi.hoisted(() => ({ current: new URLSearchParams() }));
const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
const history = vi.hoisted(() => ({ leaveWizardEntry: vi.fn(), pushWizardEntry: vi.fn() }));

vi.mock('next/navigation', () => ({ useSearchParams: () => params.current }));
vi.mock('next-intl', () => ({
    useLocale: () => 'en',
    useTranslations: (ns: string) => (key: string, values?: Record<string, unknown>) => `${ns}.${key}${values ? JSON.stringify(values) : ''}`,
}));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => (key: string) => ({ name: `name:${key}` }) }));
vi.mock('@/lib/createEventWizardHistory', () => history);
vi.mock('@/components/ui/modal', () => ({
    Modal: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? <div role="dialog">{children}</div> : null),
}));

function entry(
    code: string,
    sortOrder: number,
    moduleKeys: string[],
    config: PlanTierResponseDto = eventPlan(code, moduleKeys, { sortOrder, maxMembers: 100 * sortOrder }),
) {
    return {
        config,
        featured: false,
        presentation: {
            code,
            name: code,
            audience: `Up to ${100 * sortOrder} guests`,
            storage: '25 GB',
            durations: [{ id: `${code}-3`, months: 3, price: `€${sortOrder}9`, listPrice: null }],
            defaultDurationId: `${code}-3`,
        },
    };
}
const marketing = vi.hoisted(() => ({ current: {} as { full: unknown[]; lite: unknown[] } }));
vi.mock('@/hooks/useMarketingPlanOptions', () => ({ useMarketingPlanOptions: () => marketing.current }));
const ONE_LINE = {
    full: [
        entry('START', 1, ['posts', 'gallery', 'qr_cards', 'playlist', 'schedule']),
        entry('STORY', 2, ['posts', 'gallery', 'qr_cards', 'playlist', 'schedule', 'rsvp']),
    ],
    lite: [],
};

beforeEach(() => {
    marketing.current = ONE_LINE;
    params.current = new URLSearchParams('create=1&step=plan&sheet=plans');
    form.current = {
        get eventPlans() {
            return [...marketing.current.full, ...marketing.current.lite].map((option) => (option as { config: PlanTierResponseDto }).config);
        },
        modules: [],
        media: {},
        selectedCode: 'START',
        durationPicks: {},
        onSelectPlan: vi.fn(),
        selectedEventType: 'WEDDING',
    };
});
afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('PlansSheet', () => {
    it('stays shut without the sheet param', () => {
        params.current = new URLSearchParams('create=1&step=plan');
        render(<PlansSheet />);
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('lists the plans of one product with their lines and prices', () => {
        render(<PlansSheet />);
        expect(screen.getByText('CreateEventPage.wizard.plans.andMore{"features":"name:gallery, name:qr_cards, name:playlist"}')).toBeInTheDocument();
        expect(screen.getByText('CreateEventPage.wizard.plans.everythingInPlus{"plan":"START","features":"name:rsvp"}')).toBeInTheDocument();
        expect(screen.getByText('CreateEventPage.typeStartingPrice{"price":"€19"}')).toBeInTheDocument();
        expect(screen.getAllByRole('radio')).toHaveLength(2);
        expect(screen.queryByRole('group')).not.toBeInTheDocument();
    });

    it('picks the chosen row and closes', () => {
        render(<PlansSheet />);
        fireEvent.click(screen.getByRole('radio', { name: /STORY/ }));
        fireEvent.click(screen.getByRole('button', { name: 'CreateEventPage.wizard.plans.choose{"plan":"STORY"}' }));
        expect(form.current.onSelectPlan).toHaveBeenCalledWith('STORY');
        expect(history.leaveWizardEntry).toHaveBeenCalledWith('sheet', expect.not.stringContaining('sheet='));
    });
});

describe('PlansSheet with several products', () => {
    const table = (code: string) => {
        const plan = TABLE_PLANS.find((candidate) => candidate.code === code)!;
        return entry(code, 1, plan.moduleKeys, plan);
    };

    it('groups the sizes under their product, which says once what it includes', () => {
        marketing.current = { full: [table('WEDDING_FEED_100'), table('WEDDING_FEED_200')], lite: [table('WEDDING_QR')] };
        render(<PlansSheet />);

        const feed = screen.getByRole('group', { name: 'PlanNames.products.FEED' });
        expect(within(feed).getAllByRole('radio')).toHaveLength(2);
        expect(within(feed).getAllByText(/andMore/)).toHaveLength(1);
        expect(within(feed).queryByText(/everythingIn/)).not.toBeInTheDocument();
        // One plan named like its product needs no heading over it.
        expect(screen.getAllByRole('group')).toHaveLength(1);
        expect(screen.getByRole('radio', { name: /PlanNames.products.QR/ })).toBeInTheDocument();
        expect(screen.queryByText('LandingPage.pricing.liteHeading')).not.toBeInTheDocument();
    });

    it('lists the invitation once, without its extras, and keeps them when it is chosen again', () => {
        const all = (codes: string[]) =>
            COMBINATION_PLANS.filter((plan) => codes.includes(plan.product!)).map((plan) => entry(plan.code, 1, plan.moduleKeys, plan));
        marketing.current = { full: all(['FEED', 'ALL']), lite: all(['INVITATION', 'INVITATION_QR', 'INVITATION_BOOK', 'QR']) };
        form.current = { ...form.current, eventPlans: COMBINATION_PLANS, selectedCode: 'WEDDING_INVITATION_QR' };
        render(<PlansSheet />);
        // The invitation, three sizes of Social Feed and QR photos.
        expect(screen.getAllByRole('radio')).toHaveLength(5);
        const invitation = screen.getByRole('radio', { name: /PlanNames.products.INVITATION/ });
        expect(invitation).toBeChecked();
        expect(invitation).toHaveTextContent('75€');
        const choose = () => fireEvent.click(screen.getByRole('button', { name: /plans.choose/ }));
        choose();
        expect(form.current.onSelectPlan).toHaveBeenLastCalledWith('WEDDING_INVITATION_QR');
        fireEvent.click(screen.getByRole('radio', { name: /PlanNames.products.QR/ }));
        choose();
        expect(form.current.onSelectPlan).toHaveBeenLastCalledWith('WEDDING_QR');
    });

    it('compares plans made by hand only inside their product', () => {
        marketing.current = { full: ONE_LINE.full, lite: [table('WEDDING_QR')] };
        render(<PlansSheet />);
        const feed = screen.getByRole('group', { name: 'PlanNames.products.FEED' });
        expect(within(feed).getByText(/everythingInPlus\{"plan":"START"/)).toBeInTheDocument();
        expect(within(feed).getByRole('radio', { name: /STORY/ })).toBeInTheDocument();
    });

    it('says "from" only of a plan with more than one price', () => {
        const options = (cents: number[]) =>
            eventPlanOptions(
                'P',
                cents.map((amount, index) => [index + 1, amount]),
            );
        const plan = (code: string, cents: number[]) =>
            entry(code, 1, ['gallery'], eventPlan(code, ['gallery'], { product: code, initialOptions: options(cents) }));
        marketing.current = { full: [], lite: [plan('QR', [4900]), plan('WISHBOOK', [3900, 2900])] };
        render(<PlansSheet />);
        expect(screen.getByRole('radio', { name: /QR/ })).toHaveTextContent(/49€$/);
        expect(screen.getByRole('radio', { name: /WISHBOOK/ })).toHaveTextContent('CreateEventPage.typeStartingPrice{"price":"29€"}');
    });
});
