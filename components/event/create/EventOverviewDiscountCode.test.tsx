import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EventOverviewDiscountCode } from '@/components/event/create/EventOverviewDiscountCode';

const form = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/providers/createEvent/CreateEventFormContext', () => ({ useCreateEventForm: () => form.current }));

const SALE = [{ source: 'PLAN_PROMOTION', label: 'Black Friday', percent: 30, campaignId: 'c-1' }];

function formWith(discounts: unknown[] | null, checkoutCodeError: string | null = null) {
    return {
        checkoutCode: 'PARTNER10',
        appliedCheckoutCode: discounts ? 'PARTNER10' : null,
        checkoutCodePreview: discounts && { label: 'PARTNER10', combinedDiscountPercent: 30, payableAmountMinor: 4_900, currency: 'EUR', breakdown: { discounts } },
        checkoutCodeError,
        isCheckingCheckoutCode: false,
        onCheckoutCodeChange: vi.fn(),
        clearCheckoutCode: vi.fn(),
    };
}

function renderCode(discounts: unknown[] | null, applyCheckoutCode = vi.fn()) {
    form.current = { ...formWith(discounts), applyCheckoutCode };
    render(<EventOverviewDiscountCode />);
}

const outbid = () => screen.queryByText('collaboration.saleIsLower');

// jsdom has no scrollIntoView. Which elements were scrolled to, by their text.
const scrolledTo: (string | null)[] = [];
beforeEach(() => {
    scrolledTo.length = 0;
    Element.prototype.scrollIntoView = function scrollIntoView() {
        scrolledTo.push(this.textContent);
    };
});

describe('EventOverviewDiscountCode', () => {
    afterEach(() => {
        cleanup();
        delete (Element.prototype as Partial<Element>).scrollIntoView;
    });

    it('says the current sale is already bigger than the code', () => {
        renderCode(SALE);
        expect(outbid()).toBeTruthy();
    });

    // The answer lands under the field, which on a computer is just below the wizard's visible part.
    it.each([
        ['the sale sentence', SALE, null, 'collaboration.saleIsLower'],
        ['what is wrong with the code', null, 'Unknown code', 'Unknown code'],
    ])('brings the answer into view after Apply: %s', async (_name, discounts, error, answer) => {
        renderCode(
            null,
            vi.fn(async () => {
                form.current = formWith(discounts, error);
            }),
        );
        await act(async () => fireEvent.click(screen.getByRole('button', { name: 'collaboration.apply' })));
        expect(scrolledTo).toEqual([answer]);
    });

    it('leaves the page where it is when the host comes back to an applied code', () => {
        renderCode(SALE);
        expect(outbid()).toBeTruthy();
        expect(scrolledTo).toEqual([]);
    });

    it('says nothing about a sale when the code priced the plan', () => {
        renderCode([{ source: 'CODE', label: 'PARTNER10', percent: 10 }]);
        expect(outbid()).toBeNull();
    });

    it('says nothing about a sale before a code is applied', () => {
        renderCode(null);
        expect(outbid()).toBeNull();
    });
});
