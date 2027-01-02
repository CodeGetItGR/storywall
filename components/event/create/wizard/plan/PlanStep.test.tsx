import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PlanStep } from '@/components/event/create/wizard/plan/PlanStep';
import { COMBINATION_PLANS, eventPlan, eventPlanOptions, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import type { PlanTierResponseDto } from '@/lib/api/types';
import type { PricedExtraId } from '@/lib/invitationExtras';
import type { SingleProduct } from '@/lib/site/combinations';
import { type CreateEventTrial, CreateEventTrialContext } from '@/providers/createEvent/CreateEventTrialContext';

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
function cards(plans: PlanTierResponseDto[], storage: Record<string, string> = {}) {
    const card = (plan: PlanTierResponseDto) => {
        const { presentation, ...rest } = entry(plan.code, plan.sortOrder, plan.maxMembers, plan.moduleKeys);
        const durations = plan.initialOptions.map(({ id, months, priceAmountMinor }) => ({
            id,
            months,
            price: `${priceAmountMinor / 100}€`,
            listPrice: null,
        }));
        return {
            ...rest,
            config: plan,
            presentation: { ...presentation, storage: storage[plan.code] ?? presentation.storage, durations, defaultDurationId: durations[0].id },
        };
    };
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
        eventPlans: [...plans.full, ...plans.lite].map((option) => (option as { config: PlanTierResponseDto }).config),
        modules: [],
        media: {},
        selectedCode,
        durationPicks: {},
        onSelectPlan,
        onSelectPlanDuration,
        isPlansLoading: false,
        missingProducts: [],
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
        setup('WEDDING_QR_WISHBOOK', cards(TABLE_PLANS));
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('CreateEventPage.wizard.plan.headingLite');
        expect(screen.getAllByRole('radiogroup')[0]).toHaveAccessibleName('CreateEventPage.wizard.plan.headingLite');
        expect(products().map((button) => button.textContent)).toEqual(
            ['INVITATION', 'FEED', 'QR', 'WISHBOOK', 'QR_WISHBOOK'].map((product) => expect.stringContaining(`PlanNames.products.${product}`)),
        );
        expect(products()[4]).toHaveAttribute('aria-checked', 'true');
        expect(products().filter((button) => button.tabIndex === 0)).toHaveLength(1);
    });

    it('asks for the guests of that product under its own heading', () => {
        const { onSelectPlan } = setup('WEDDING_FEED_200', cards(TABLE_PLANS));
        expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('CreateEventPage.wizard.plan.heading');
        const sizes = within(screen.getByRole('radiogroup', { name: 'CreateEventPage.wizard.plan.heading' })).getAllByRole('radio');
        expect(sizes).toHaveLength(3);
        fireEvent.click(sizes[2]);
        expect(onSelectPlan).toHaveBeenCalledWith('WEDDING_FEED_300');
    });

    it('asks no guests of a product with one plan', () => {
        setup('WEDDING_QR', cards(TABLE_PLANS));
        expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument();
    });

    it('keeps the guest limit when the product changes, by tap or by arrow key', () => {
        const { onSelectPlan } = setup('WEDDING_ALL_200', cards(TABLE_PLANS));
        fireEvent.click(products()[1]);
        expect(onSelectPlan).toHaveBeenLastCalledWith('WEDDING_FEED_200');
        fireEvent.keyDown(products()[0], { key: 'ArrowRight' });
        expect(onSelectPlan).toHaveBeenLastCalledWith('WEDDING_FEED_200');
    });

    it('leaves the plan alone when its own product is tapped', () => {
        const { onSelectPlan } = setup('WEDDING_ALL_200', cards(TABLE_PLANS));
        fireEvent.click(products()[0]);
        expect(onSelectPlan).not.toHaveBeenCalled();
    });

    it('names the card by its product, the guests staying on the line below, never by the size before it', () => {
        setup('WEDDING_FEED_200', cards(TABLE_PLANS));
        expect(screen.getByText('Up to 200 guests · 25 GB')).toBeInTheDocument();
        expect(screen.getAllByText('PlanNames.products.FEED')).toHaveLength(2);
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
        setup(small.code, cards([{ ...large, sortOrder: 0 }, { ...small, sortOrder: 1 }, eventPlan('OLD', ['rsvp'], { sortOrder: 9 })]));
        const labels = within(screen.getByRole('radiogroup', { name: 'PlanNames.products.FEED' }))
            .getAllByRole('radio')
            .map((button) => button.textContent);
        expect(labels).toEqual([expect.stringContaining('"count":200'), expect.stringContaining('"count":100')]);
    });
});

const keepOnDesign = vi.fn();
const showGuestBook = vi.fn();
// A plan made by hand, still on sale: the step lists the plans as before.
const BESIDE_AN_OLD_PLAN = [...COMBINATION_PLANS, eventPlan('OLD', ['rsvp'], { sortOrder: 99 })];
// The step with a form that keeps what is picked.
function live(
    plans: PlanTierResponseDto[],
    start: string,
    {
        months = 12,
        trial,
        extras = [],
        storage = {},
        missing = [],
    }: { months?: number; trial?: object; extras?: PricedExtraId[]; storage?: Record<string, string>; missing?: SingleProduct[] } = {},
) {
    marketing.current = cards(plans, storage);
    const step = () => (
        <CreateEventTrialContext.Provider
            value={trial ? ({ extras, setExtras: keepOnDesign, showGuestBook, texts: {} } as unknown as CreateEventTrial) : null}
        >
            <PlanStep />
        </CreateEventTrialContext.Provider>
    );
    const option = (code: string, length = months) =>
        plans.find((plan) => plan.code === code)?.initialOptions.find((entry) => entry.months === length);
    const update = (code: string, optionId?: string) => {
        const { durationPicks } = form.current as { durationPicks: Record<string, string> };
        form.current = { ...form.current, selectedCode: code, durationPicks: optionId ? { ...durationPicks, [code]: optionId } : durationPicks };
        view.rerender(step());
    };
    form.current = {
        eventPlans: plans,
        modules: [],
        media: {},
        selectedCode: start,
        durationPicks: { [start]: option(start)?.id },
        onSelectPlan: (code: string) => update(code),
        onSelectPlanDuration: update,
        isPlansLoading: false,
        missingProducts: missing,
        selectedEventType: 'WEDDING',
        trial: trial ?? null,
    };
    const view = render(step());
}
const selected = () => form.current.selectedCode;
const list = () => screen.getByRole('group', { name: 'PricedExtras.heading' });
const rows = () =>
    within(list())
        .getAllByRole('checkbox')
        .map((row) => [row.getAttribute('aria-label')?.split('.').at(-1), row.getAttribute('aria-checked')]);
const tap = (product: string) => fireEvent.click(within(list()).getByRole('checkbox', { name: new RegExp(`products\\.${product},`) }));
const total = () => screen.queryByRole('status')?.textContent ?? '';
const repriced = (product: string, durations: [number, number][], plans = BESIDE_AN_OLD_PLAN) =>
    plans.map((plan) => (plan.product === product ? { ...plan, initialOptions: eventPlanOptions(plan.code, durations) } : plan));

describe('PlanStep with the invitation and its extras', () => {
    it('is one product, with a price on each extra and no total until one is ticked', () => {
        live(BESIDE_AN_OLD_PLAN, 'WEDDING_INVITATION');
        const products = within(screen.getAllByRole('radiogroup')[0]).getAllByRole('radio');
        expect(products).toHaveLength(6);
        expect(products[0]).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByText('75€')).toBeInTheDocument();
        expect(rows()).toEqual([
            ['QR, +44€', 'false'],
            ['WISHBOOK, +34€', 'false'],
            ['FEED, +64€', 'false'],
        ]);
        expect(total()).toBe('');
        // An icon each, said once by the row's own name.
        expect(within(list()).getAllByAltText(/PlanNames/)).toHaveLength(3);
    });

    it('buys the plan of what is ticked, adds it up and says what two together save', () => {
        live(BESIDE_AN_OLD_PLAN, 'WEDDING_INVITATION');
        tap('QR');
        expect(selected()).toBe('WEDDING_INVITATION_QR');
        expect(total()).toBe('PriceBreakdown.total119€');
        tap('WISHBOOK');
        expect(selected()).toBe('WEDDING_INVITATION_QR_BOOK');
        expect(total()).toBe('PriceBreakdown.total129€PricedExtras.saving{"amount":"24€"}');
        tap('QR');
        expect(selected()).toBe('WEDDING_INVITATION_BOOK');
        tap('WISHBOOK');
        expect(selected()).toBe('WEDDING_INVITATION');
        // The card stays the invitation's own.
        expect(screen.getByText('75€')).toBeInTheDocument();
    });

    it('includes the others in Social Feed, which cannot be tapped, and brings back what was ticked before', () => {
        live(BESIDE_AN_OLD_PLAN, 'WEDDING_INVITATION_QR');
        tap('FEED');
        expect(selected()).toBe('WEDDING_ALL_100');
        expect(rows()).toEqual([
            ['included', 'true'],
            ['included', 'true'],
            ['FEED, +64€', 'true'],
        ]);
        // The invitation and Social Feed alone: 75 + 89 - 139.
        expect(total()).toBe('PriceBreakdown.total139€PricedExtras.saving{"amount":"25€"}');
        tap('QR');
        expect(selected()).toBe('WEDDING_ALL_100');
        expect(within(list()).getByRole('checkbox', { name: /products\.QR,/ })).toHaveAttribute('aria-disabled', 'true');
        tap('FEED');
        expect(selected()).toBe('WEDDING_INVITATION_QR');
    });

    it('unticks Social Feed to nothing when what was ticked costs more than it', () => {
        live(repriced('INVITATION_QR_BOOK', [[12, 15000]]), 'WEDDING_ALL_100', { trial: {}, extras: ['qr', 'wishbook'] });
        tap('FEED');
        expect(selected()).toBe('WEDDING_INVITATION');
    });

    it('asks the guests only with Social Feed, and keeps the size', () => {
        live(BESIDE_AN_OLD_PLAN, 'WEDDING_INVITATION');
        const sizes = () => screen.queryByRole('radiogroup', { name: 'CreateEventPage.wizard.plan.heading' });
        expect(sizes()).toBeNull();
        tap('FEED');
        expect(within(sizes()!).getAllByRole('radio')).toHaveLength(3);
        fireEvent.click(within(sizes()!).getAllByRole('radio')[1]);
        expect(selected()).toBe('WEDDING_ALL_200');
        expect(rows()[2]).toEqual(['FEED, +94€', 'true']);
        expect(total()).toContain('169€');
    });

    it('takes the plan of the new length, with the size kept', () => {
        const plans = BESIDE_AN_OLD_PLAN.map((plan) => {
            const [year] = plan.initialOptions;
            return {
                ...plan,
                initialOptions: eventPlanOptions(plan.code, [
                    [6, year.priceAmountMinor - 2000],
                    [12, year.priceAmountMinor],
                ]),
            };
        });
        live(plans, 'WEDDING_ALL_200');
        fireEvent.click(screen.getByRole('radio', { name: 'Durations.months{"count":6}' }));
        expect(selected()).toBe('WEDDING_ALL_200');
        expect(form.current.durationPicks).toMatchObject({ WEDDING_ALL_200: 'WEDDING_ALL_200-6' });
        expect(screen.getByText('55€')).toBeInTheDocument();
        expect(total()).toContain('149€');
        tap('FEED');
        expect(form.current.durationPicks).toMatchObject({ WEDDING_INVITATION: 'WEDDING_INVITATION-6' });
    });

    it('keeps what is ticked on the design, with what was ticked before Social Feed', () => {
        keepOnDesign.mockClear();
        live(BESIDE_AN_OLD_PLAN, 'WEDDING_INVITATION', { trial: { isLocked: false, saving: null } });
        for (const product of ['QR', 'WISHBOOK', 'FEED', 'FEED', 'QR']) tap(product);
        expect(keepOnDesign.mock.calls.map(([extras]) => extras)).toEqual([['qr'], ['qr'], ['qr', 'socialFeed'], ['qr'], []]);
    });

    it('says the storage of what is bought, not of the invitation alone', () => {
        live(BESIDE_AN_OLD_PLAN, 'WEDDING_INVITATION', { storage: { WEDDING_INVITATION_QR: '50 GB' } });
        expect(screen.getByText('25 GB')).toBeInTheDocument();
        tap('QR');
        expect(screen.getByText('50 GB')).toBeInTheDocument();
    });

    it('offers only the lengths everything ticked is sold for', () => {
        const both: [number, number][] = [
            [6, 5500],
            [12, 7500],
        ];
        const halfYear = () => screen.queryByRole('radio', { name: 'Durations.months{"count":6}' });
        live(repriced('INVITATION', both), 'WEDDING_INVITATION_QR');
        expect(halfYear()).toBeNull();
        fireEvent.click(within(list()).getByRole('checkbox', { name: /products\.QR,/ }));
        expect(selected()).toBe('WEDDING_INVITATION');
        fireEvent.click(halfYear()!);
        expect(selected()).toBe('WEDDING_INVITATION');
        // None of them is sold for that long.
        expect(screen.queryByRole('group', { name: 'PricedExtras.heading' })).toBeNull();
    });

    it('hides an extra without a price', () => {
        live(TABLE_PLANS, 'WEDDING_INVITATION');
        expect(rows()).toEqual([['FEED, +64€', 'false']]);
    });

    it('starts on the invitation alone when its button is tapped, whatever the guests were', () => {
        live(BESIDE_AN_OLD_PLAN, 'WEDDING_FEED_200');
        expect(screen.queryByRole('group', { name: 'PricedExtras.heading' })).toBeNull();
        fireEvent.click(within(screen.getAllByRole('radiogroup')[0]).getAllByRole('radio')[0]);
        expect(selected()).toBe('WEDDING_INVITATION');
    });

    it('is the plan as before where the invitation alone is not sold', () => {
        live(
            BESIDE_AN_OLD_PLAN.filter((plan) => plan.product !== 'INVITATION'),
            'WEDDING_INVITATION_QR',
        );
        expect(screen.queryByRole('group', { name: 'PricedExtras.heading' })).toBeNull();
        expect(within(screen.getAllByRole('radiogroup')[0]).getAllByRole('radio')).toHaveLength(9);
    });

    it('has nothing to compare while publishing a design, and brings back its own picks', () => {
        const plans = BESIDE_AN_OLD_PLAN.filter((plan) => plan.moduleKeys.includes('save_my_date'));
        live(plans, 'WEDDING_ALL_100', {
            trial: { isLocked: false, plansOnSale: BESIDE_AN_OLD_PLAN, saving: { amountMinor: 2500, currency: 'EUR' } },
            extras: ['qr', 'socialFeed'],
        });
        expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('CreateEventPage.wizard.plan.headingLite');
        expect(screen.queryByRole('button', { name: 'CreateEventPage.wizard.plan.compare' })).toBeNull();
        expect(total()).toContain('PricedExtras.saving{"amount":"25€"}');
        tap('FEED');
        expect(selected()).toBe('WEDDING_INVITATION_QR');
    });

    it.each(['INVITATION_QR', 'INVITATION'])('shows only the plan and its length once the event exists: %s', (product) => {
        const plans = repriced(product, [
            [6, 9900],
            [12, 11900],
        ]).filter((plan) => plan.product === product);
        live(plans, `WEDDING_${product}`, { trial: { isLocked: true, saving: null } });
        expect(screen.getByText(`PlanNames.products.${product}`, { selector: 'span.font-extrabold' })).toBeInTheDocument();
        expect(screen.getByText('119€')).toBeInTheDocument();
        expect(screen.queryByRole('checkbox')).toBeNull();
        fireEvent.click(screen.getByRole('radio', { name: 'Durations.months{"count":6}' }));
        expect(form.current.durationPicks).toMatchObject({ [`WEDDING_${product}`]: `WEDDING_${product}-6` });
    });
});

describe('PlanStep where every price comes from a price table', () => {
    const HEADING = 'CreateEventPage.wizard.plan.headingLite';
    const products = () => within(screen.getByRole('group', { name: HEADING })).getAllByRole('checkbox');
    const ticks = () =>
        products().map((row) => [row.getAttribute('aria-label')?.replace('PlanNames.products.', ''), row.getAttribute('aria-checked')]);
    const tick = (product: string) => fireEvent.click(products().find((row) => row.getAttribute('aria-label')?.includes(`.${product},`))!);
    const slider = () => screen.queryByRole('slider') as HTMLInputElement | null;

    it('has a tick and a price of its own for each product, and the total of the one it opens on', () => {
        live(COMBINATION_PLANS, 'WEDDING_INVITATION');
        expect(ticks()).toEqual([
            ['INVITATION, 75€', 'true'],
            ['FEED, PricedExtras.from{"price":"89€"}', 'false'],
            ['QR, 59€', 'false'],
            ['WISHBOOK, 49€', 'false'],
        ]);
        expect(total()).toBe('PricedExtras.total75€');
        // The price is said once, and nothing else asks what to buy.
        expect(screen.getAllByText('75€')).toHaveLength(2);
        expect(screen.queryByRole('radiogroup')).toBeNull();
        expect(screen.queryByRole('button', { name: 'CreateEventPage.wizard.plan.compare' })).toBeNull();
        expect(slider()).toBeNull();
    });

    it('takes the discount off what is ticked together', () => {
        live(COMBINATION_PLANS, 'WEDDING_INVITATION');
        tick('QR');
        expect(selected()).toBe('WEDDING_INVITATION_QR');
        expect(total()).toBe('PricedExtras.discount−15€PricedExtras.total119€');
        tick('WISHBOOK');
        expect(selected()).toBe('WEDDING_INVITATION_QR_BOOK');
        expect(total()).toBe('PricedExtras.discount−54€PricedExtras.total129€');
        tick('INVITATION');
        expect(selected()).toBe('WEDDING_QR_WISHBOOK');
        expect(total()).toBe('PricedExtras.discount−29€PricedExtras.total79€');
    });

    it('includes QR photos and the guest book in Social Feed, and brings back what was ticked before', () => {
        live(COMBINATION_PLANS, 'WEDDING_INVITATION_QR');
        tick('FEED');
        expect(selected()).toBe('WEDDING_ALL_100');
        expect(ticks()).toEqual([
            ['INVITATION, 75€', 'true'],
            ['FEED, 89€', 'true'],
            ['QR, PricedExtras.included', 'true'],
            ['WISHBOOK, PricedExtras.included', 'true'],
        ]);
        expect(total()).toBe('PricedExtras.discount−25€PricedExtras.total139€');
        tick('QR');
        expect(selected()).toBe('WEDDING_ALL_100');
        expect(products()[2]).toHaveAttribute('aria-disabled', 'true');
        tick('FEED');
        expect(selected()).toBe('WEDDING_INVITATION_QR');
    });

    it('asks how many guests Social Feed is for, each number at its own price', () => {
        live(COMBINATION_PLANS, 'WEDDING_INVITATION');
        tick('FEED');
        expect(slider()).toHaveAccessibleName('CreateEventPage.wizard.plan.heading');
        expect([slider()!.value, slider()!.max, slider()!.getAttribute('aria-valuetext')]).toEqual(['0', '2', 'PlanNames.guests{"count":100}']);
        fireEvent.change(slider()!, { target: { value: '2' } });
        expect(selected()).toBe('WEDDING_ALL_300');
        expect(ticks()[1]).toEqual(['FEED, 149€', 'true']);
        expect(total()).toBe('PricedExtras.discount−25€PricedExtras.total199€');
        // Said by the slider, so not on the card too.
        expect(screen.queryByText(/Up to 300 guests/)).toBeNull();
        tick('INVITATION');
        expect(selected()).toBe('WEDDING_FEED_300');
        expect(slider()!.value).toBe('2');
    });

    it('says the number of guests on the card when there is only one', () => {
        live(
            COMBINATION_PLANS.filter(({ maxMembers }) => maxMembers === null || maxMembers === 100),
            'WEDDING_FEED_100',
        );
        expect(slider()).toBeNull();
        expect(screen.getByText('Up to 100 guests · 25 GB')).toBeInTheDocument();
    });

    it('keeps the last product ticked', () => {
        live(COMBINATION_PLANS, 'WEDDING_QR');
        expect(products()[2]).toHaveAttribute('aria-disabled', 'true');
        tick('QR');
        expect(selected()).toBe('WEDDING_QR');
        tick('WISHBOOK');
        expect(products()[2]).not.toHaveAttribute('aria-disabled');
    });

    it('says what was asked for and is not sold for this event', () => {
        const plans = COMBINATION_PLANS.filter(({ product }) => product !== 'FEED' && product !== 'ALL');
        live(plans, 'WEDDING_INVITATION', { missing: ['FEED'] });
        expect(screen.getByText('CreateEventPage.wizard.plan.missing{"product":"PlanNames.products.FEED"}')).toBeInTheDocument();
        expect(products()).toHaveLength(3);
    });

    it('publishes a design with the invitation, and keeps the picks on it', () => {
        keepOnDesign.mockClear();
        showGuestBook.mockClear();
        const plans = COMBINATION_PLANS.filter((plan) => plan.moduleKeys.includes('save_my_date'));
        live(plans, 'WEDDING_INVITATION', { trial: { isLocked: false, plansOnSale: COMBINATION_PLANS, saving: null } });
        expect(products()[0]).toHaveAttribute('aria-disabled', 'true');
        for (const product of ['INVITATION', 'QR', 'WISHBOOK', 'FEED', 'INVITATION', 'FEED', 'QR']) tick(product);
        expect(selected()).toBe('WEDDING_INVITATION_BOOK');
        expect(keepOnDesign.mock.calls.map(([extras]) => extras)).toEqual([['qr'], ['qr'], ['qr', 'socialFeed'], ['qr'], []]);
        expect(showGuestBook.mock.calls.map(([shown]) => shown)).toEqual([false, true, true, true]);
    });

    it("brings back the design's own picks when Social Feed is taken out", () => {
        const plans = COMBINATION_PLANS.filter((plan) => plan.moduleKeys.includes('save_my_date'));
        live(plans, 'WEDDING_ALL_100', {
            trial: { isLocked: false, plansOnSale: COMBINATION_PLANS, saving: null },
            extras: ['qr', 'socialFeed'],
        });
        tick('FEED');
        expect(selected()).toBe('WEDDING_INVITATION_QR');
    });
});
