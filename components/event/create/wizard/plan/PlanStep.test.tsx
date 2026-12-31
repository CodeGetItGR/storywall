import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanStep } from '@/components/event/create/wizard/plan/PlanStep';
import { COMBINATION_PLANS, eventPlan, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { PlanTierResponseDto } from '@/lib/api/types';

const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
const marketing = vi.hoisted(() => ({ current: { full: [] as unknown[], lite: [] as unknown[] } }));

vi.mock('next-intl', () => ({
    useLocale: () => 'en',
    useTranslations: (ns: string) => (key: string, values?: Record<string, unknown>) => `${ns}.${key}${values ? JSON.stringify(values) : ''}`,
}));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));
vi.mock('@/hooks/useModuleCopy', () => ({ useModuleCopy: () => (key: string) => ({ name: `name:${key}` }) }));
vi.mock('@/components/event/create/wizard/plan/PlansSheet', () => ({ PlansSheet: () => null }));
vi.mock('@/hooks/useCreateEventPlansSheet', () => ({ useCreateEventPlansSheet: () => ({ open: vi.fn() }) }));
vi.mock('@/hooks/useMarketingPlanOptions', () => ({ useMarketingPlanOptions: () => marketing.current }));
vi.mock('@/components/event/create/wizard/CreateEventFeatureIcon', () => ({ CreateEventFeatureIcon: () => null }));

function option(code: string, months = 6, price = '€99') {
    return { id: `${code}-${months}`, months, price, listPrice: null };
}
function entry(code: string, sortOrder: number, maxMembers: number | null, moduleKeys: string[], takesGuests = true) {
    const requirements = takesGuests ? null : { takesGuests: false, needsSchedule: false, needsVenue: false };
    return {
        config: eventPlan(code, moduleKeys, { sortOrder, maxMembers, requirements: requirements ?? undefined }),
        featured: false,
        presentation: {
            code,
            name: code,
            audience: `Up to ${maxMembers} guests`,
            storage: '25 GB',
            durations: [option(code), option(code, 12, '€119')],
            defaultDurationId: `${code}-6`,
        },
    };
}

// The cards of real plans, as useMarketingPlanOptions builds them.
function cards(plans: PlanTierResponseDto[]) {
    const card = (plan: PlanTierResponseDto) => ({
        ...entry(plan.code, plan.sortOrder, plan.maxMembers, plan.moduleKeys),
        config: plan,
    });
    const lite = plans.filter((plan) => plan.requirements?.takesGuests === false);
    return { full: plans.filter((plan) => !lite.includes(plan)).map(card), lite: lite.map(card) };
}

function setup(
    selectedCode = 'STORY',
    plans: { full: unknown[]; lite: unknown[] } = {
        full: [
            entry('START', 1, 150, ['gallery', 'posts']),
            entry('STORY', 2, 300, ['gallery', 'posts', 'stories', 'rsvp']),
            entry('SIGNATURE', 3, 2500, ['gallery', 'posts', 'stories', 'rsvp']),
        ],
        lite: [],
    },
) {
    const onSelectPlan = vi.fn();
    const onSelectPlanDuration = vi.fn();
    marketing.current = plans;
    form.current = {
        eventPlans: [],
        modules: [],
        media: {},
        selectedCode,
        durationPicks: {},
        onSelectPlan,
        onSelectPlanDuration,
        isPlansLoading: false,
        selectedEventType: 'WEDDING',
    };
    render(<PlanStep />);
    return { onSelectPlan, onSelectPlanDuration };
}

afterEach(cleanup);

describe('PlanStep', () => {
    it('asks the guest count with one chip per plan, the picked plan chip checked', () => {
        setup();
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('CreateEventPage.wizard.plan.heading');
        const chips = screen.getAllByRole('radio', { name: /CreateEventPage.wizard.plan/ });
        expect(chips.map((chip) => chip.textContent)).toEqual([
            'CreateEventPage.wizard.plan.upTo{"count":150}',
            'CreateEventPage.wizard.plan.upTo{"count":300}',
            'CreateEventPage.wizard.plan.moreThan{"count":300}',
        ]);
        expect(chips[1]).toHaveAttribute('aria-checked', 'true');
    });

    it('picks the plan of the tapped chip', () => {
        const { onSelectPlan } = setup();
        fireEvent.click(screen.getAllByRole('radio', { name: /CreateEventPage.wizard.plan/ })[0]);
        expect(onSelectPlan).toHaveBeenCalledWith('START');
    });

    it('shows the suggested plan card with its badge, price and what it adds', () => {
        setup();
        expect(screen.getByText('CreateEventPage.wizard.plan.bestFit')).toBeInTheDocument();
        expect(screen.getByText('STORY')).toBeInTheDocument();
        expect(screen.getByText('€99')).toBeInTheDocument();
        expect(screen.getByText('CreateEventPage.wizard.plan.everythingInPlus{"plan":"START"}')).toBeInTheDocument();
        expect(screen.getByText('name:rsvp')).toBeInTheDocument();
    });

    it('changes the duration on the card', () => {
        const { onSelectPlanDuration } = setup();
        fireEvent.click(screen.getByRole('radio', { name: 'Durations.months{"count":12}' }));
        expect(onSelectPlanDuration).toHaveBeenCalledWith('STORY', 'STORY-12');
    });

    it('offers to compare the plans when there is more than one', () => {
        setup();
        expect(screen.getByRole('button', { name: 'CreateEventPage.wizard.plan.compare' })).toBeInTheDocument();
    });

    it('hides the compare link when only one plan is offered', () => {
        setup('STORY', { full: [entry('STORY', 1, 10, ['gallery', 'posts'])], lite: [] });
        expect(screen.getByText('STORY')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'CreateEventPage.wizard.plan.compare' })).not.toBeInTheDocument();
    });

    it('asks no guest count for a lite plan, so nothing on the step swaps it for a full plan', () => {
        const { onSelectPlan } = setup('WISHBOOK', {
            full: [entry('START', 1, 150, ['gallery', 'posts']), entry('STORY', 2, 300, ['gallery', 'posts', 'rsvp'])],
            lite: [entry('WISHBOOK', 0, 10, ['wishbook'], false)],
        });
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('CreateEventPage.wizard.plan.headingLite');
        expect(screen.queryByRole('radio', { name: /CreateEventPage.wizard.plan/ })).not.toBeInTheDocument();
        expect(screen.getByText('WISHBOOK')).toBeInTheDocument();
        expect(screen.getByText('25 GB')).toBeInTheDocument();
        expect(onSelectPlan).not.toHaveBeenCalled();
    });

    it('names the guests on a full plan card', () => {
        setup();
        expect(screen.getByText('Up to 300 guests · 25 GB')).toBeInTheDocument();
    });

    it('counts a lite plan as a second plan to compare', () => {
        setup('STORY', { full: [entry('STORY', 1, 10, ['gallery', 'posts'])], lite: [entry('LITE', 0, 10, ['gallery'])] });
        expect(screen.getByRole('button', { name: 'CreateEventPage.wizard.plan.compare' })).toBeInTheDocument();
    });
});

describe('PlanStep with several products', () => {
    const products = () => within(screen.getAllByRole('radiogroup')[0]).getAllByRole('radio');

    it('asks what to buy first, each product with its price for this type', () => {
        setup('WEDDING_ALL_200', cards(TABLE_PLANS));
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('CreateEventPage.wizard.plan.headingLite');
        expect(screen.getAllByRole('radiogroup')[0]).toHaveAccessibleName('CreateEventPage.wizard.plan.headingLite');
        expect(products().map((button) => button.textContent)).toEqual(
            ['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'QR_WISHBOOK', 'ALL'].map((product) => expect.stringContaining(`PlanNames.products.${product}`)),
        );
        expect(products()[5]).toHaveAttribute('aria-checked', 'true');
        expect(products().filter((button) => button.tabIndex === 0)).toHaveLength(1);
    });

    it('sells the combinations too once they have a price, without asking for guests', () => {
        const { onSelectPlan } = setup('WEDDING_INVITATION_QR', cards(COMBINATION_PLANS));
        const names = products().map((button) => button.textContent);
        expect(names).toHaveLength(9);
        expect(names[5]).toContain('PlanNames.products.INVITATION_QR');
        expect(products()[5]).toHaveAttribute('aria-checked', 'true');
        expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
        fireEvent.click(products()[7]);
        expect(onSelectPlan).toHaveBeenLastCalledWith('WEDDING_INVITATION_QR_BOOK');
    });

    it('asks for the guests of that product under its own heading', () => {
        const { onSelectPlan } = setup('WEDDING_ALL_200', cards(TABLE_PLANS));
        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('CreateEventPage.wizard.plan.heading');
        const sizes = within(screen.getByRole('radiogroup', { name: 'CreateEventPage.wizard.plan.heading' })).getAllByRole('radio');
        expect(sizes).toHaveLength(3);
        fireEvent.click(sizes[2]);
        expect(onSelectPlan).toHaveBeenCalledWith('WEDDING_ALL_300');
    });

    it('asks no guests of a product with one plan', () => {
        setup('WEDDING_QR', cards(TABLE_PLANS));
        expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    });

    it('keeps the guest limit when the product changes, by tap or by arrow key', () => {
        const { onSelectPlan } = setup('WEDDING_ALL_200', cards(TABLE_PLANS));
        fireEvent.click(products()[1]);
        expect(onSelectPlan).toHaveBeenLastCalledWith('WEDDING_FEED_200');
        fireEvent.keyDown(products()[5], { key: 'ArrowRight' });
        expect(onSelectPlan).toHaveBeenLastCalledWith('WEDDING_INVITATION');
    });

    it('leaves the plan alone when its own product is tapped', () => {
        const { onSelectPlan } = setup('WEDDING_ALL_200', cards(TABLE_PLANS));
        fireEvent.click(products()[5]);
        expect(onSelectPlan).not.toHaveBeenCalled();
    });

    it('names the card by its product, the guests staying on the line below, and shows the invitation first', () => {
        setup('WEDDING_ALL_200', cards(TABLE_PLANS));
        expect(screen.getByText('Up to 200 guests · 25 GB')).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('PlanNames.products.INVITATION');
        expect(screen.queryByText(/everythingInPlus/)).not.toBeInTheDocument();
    });

    it('tells plans without rising guest limits apart by name', () => {
        const qr = (code: string, sortOrder: number) =>
            eventPlan(code, ['gallery'], { sortOrder, requirements: { takesGuests: false, needsSchedule: false, needsVenue: false } });
        setup('QR_A', cards([qr('QR_A', 1), qr('QR_B', 2), TABLE_PLANS[1]]));
        expect(
            within(screen.getByRole('radiogroup', { name: 'PlanNames.products.QR' }))
                .getAllByRole('radio')
                .map((button) => button.textContent),
        ).toEqual(['QR_A', 'QR_B']);
    });

    it('names the guests of price table sizes that do not rise in order, so no two buttons read the same', () => {
        const [, small, large] = TABLE_PLANS;
        setup(small.code, cards([{ ...large, sortOrder: 0 }, { ...small, sortOrder: 1 }, TABLE_PLANS[4]]));
        const labels = within(screen.getByRole('radiogroup', { name: 'PlanNames.products.FEED' }))
            .getAllByRole('radio')
            .map((button) => button.textContent);
        expect(labels).toEqual([expect.stringContaining('"count":200'), expect.stringContaining('"count":100')]);
    });
});
