import { createTranslator, type Messages } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api/client';
import type { PlanProblemCode, PlanProblemDto } from '@/lib/api/types';
import { formatMoney } from '@/lib/billing';
import { type PlanProblemContext, planProblemLines, planProblemsOf, planRefusalLines } from '@/lib/planProblems';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

function context(locale: 'en' | 'el'): PlanProblemContext {
    const messages = locale === 'en' ? en : el;
    const modules = messages.Modules as unknown as Record<string, { name: string }>;
    return {
        t: createTranslator({ locale, messages: messages as Messages, namespace: 'AdminPage.plans' }),
        moduleName: (moduleKey) => modules[moduleKey].name,
        money: (amountMinor, currency) => formatMoney(locale, amountMinor, currency),
    };
}

function problem(code: PlanProblemCode, overrides: Partial<PlanProblemDto> = {}): PlanProblemDto {
    return { code, moduleKeys: [], kind: null, months: null, minimumAmountMinor: null, currency: null, ...overrides };
}

const needsPosts = problem('NEEDS_POSTS', { moduleKeys: ['stories', 'vendors'] });
const needsEither = problem('NEEDS_POSTS_OR_INVITATION', { moduleKeys: ['rsvp', 'wishlist'] });
const tooLow = (months: number) => problem('PRICE_TOO_LOW', { kind: 'INITIAL', months, minimumAmountMinor: 50, currency: 'EUR' });
const refusal = (errorCode: number, details: Record<string, unknown>) => new ApiError(409, { errorCode, details });

describe('planProblemLines', () => {
    it('says each problem in English', () => {
        const problems = [needsPosts, needsEither, problem('NOTHING_TO_OPEN'), tooLow(6), tooLow(1), problem('NO_DURATION')];
        expect(planProblemLines(problems, context('en'))).toEqual([
            "Guests can't use these without Posts: Stories, Vendors.",
            "Guests can't use these without Posts or Online invitation: RSVP, Gift account.",
            "Guests can't open anything on this plan. Add Posts, Gallery, Wishbook or Online invitation.",
            `The price for 6 months is too low to charge. The minimum is ${formatMoney('en', 50, 'EUR')}.`,
            `The price for 1 month is too low to charge. The minimum is ${formatMoney('en', 50, 'EUR')}.`,
            "No durations yet. Hosts can't buy this plan until you add one.",
        ]);
    });

    it('says each problem in Greek', () => {
        const problems = [needsPosts, needsEither, problem('NOTHING_TO_OPEN'), tooLow(6), tooLow(1)];
        expect(planProblemLines(problems, context('el'))).toEqual([
            'Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς Δημοσιεύσεις: Ιστορίες, Επαγγελματίες.',
            'Οι καλεσμένοι δεν μπορούν να χρησιμοποιήσουν αυτές τις ενότητες χωρίς Δημοσιεύσεις ή Ηλεκτρονική πρόσκληση: RSVP, Λογαριασμός δώρου.',
            'Οι καλεσμένοι δεν μπορούν να ανοίξουν τίποτα σε αυτό το πλάνο. Προσθέστε Δημοσιεύσεις, Συλλογή, Βιβλίο Ευχών ή Ηλεκτρονική πρόσκληση.',
            `Η τιμή για 6 μήνες είναι πολύ χαμηλή για χρέωση. Το ελάχιστο είναι ${formatMoney('el', 50, 'EUR')}.`,
            `Η τιμή για 1 μήνα είναι πολύ χαμηλή για χρέωση. Το ελάχιστο είναι ${formatMoney('el', 50, 'EUR')}.`,
        ]);
    });

    it('says the same thing once', () => {
        const extension = { ...tooLow(6), kind: 'EXTENSION' as const };
        expect(planProblemLines([tooLow(6), extension], context('en'))).toHaveLength(1);
    });

    it('leaves out a problem it has no words for', () => {
        const unknown = problem('SOMETHING_NEW' as PlanProblemCode);
        const withoutCurrency = problem('PRICE_TOO_LOW', { kind: 'INITIAL', months: 6 });
        expect(planProblemLines([unknown, withoutCurrency], context('en'))).toEqual([]);
    });
});

describe('planProblemsOf', () => {
    it('reads the problems of a plan that may not go on sale', () => {
        expect(planProblemsOf(refusal(5231, { problems: [needsPosts] }))).toEqual([needsPosts]);
    });

    it('is empty for any other error', () => {
        expect(planProblemsOf(refusal(5021, { currency: 'XYZ' }))).toEqual([]);
        expect(planProblemsOf(refusal(5231, {}))).toEqual([]);
        expect(planProblemsOf(new Error('offline'))).toEqual([]);
    });
});

describe('planRefusalLines', () => {
    it('gives every problem of a refused plan', () => {
        expect(planRefusalLines(refusal(5231, { problems: [needsPosts, problem('NOTHING_TO_OPEN')] }), context('en'))).toHaveLength(2);
    });

    it('names a currency we cannot charge in', () => {
        expect(planRefusalLines(refusal(5021, { currency: 'XYZ' }), context('en'))).toEqual(["We can't charge in XYZ."]);
        expect(planRefusalLines(refusal(5021, { currency: 'XYZ' }), context('el'))).toEqual(['Δεν γίνεται χρέωση σε XYZ.']);
    });

    it('counts the events that need Posts', () => {
        const lines = (locale: 'en' | 'el', eventCount: number) => planRefusalLines(refusal(5232, { eventCount }), context(locale));
        expect(lines('en', 1)).toEqual(["Posts can't be removed: 1 event is on this plan."]);
        expect(lines('en', 3)).toEqual(["Posts can't be removed: 3 events are on this plan."]);
        expect(lines('el', 1)).toEqual(['Η ενότητα Δημοσιεύσεις δεν μπορεί να αφαιρεθεί: 1 εκδήλωση έχει αυτό το πλάνο.']);
        expect(lines('el', 3)).toEqual(['Η ενότητα Δημοσιεύσεις δεν μπορεί να αφαιρεθεί: 3 εκδηλώσεις έχουν αυτό το πλάνο.']);
    });

    it('sends a change to a price table plan, or beside a table, to the price table', () => {
        expect(planRefusalLines(refusal(5237, {}), context('en'))).toEqual(['This plan is set in the price table.']);
        expect(planRefusalLines(refusal(5238, {}), context('el'))).toEqual(['Αυτός ο τύπος πουλάει μόνο ό,τι έχει ο πίνακας τιμών του.']);
    });

    it('is empty for an error without reasons', () => {
        expect(planRefusalLines(refusal(5021, {}), context('en'))).toEqual([]);
        expect(planRefusalLines(refusal(2001, {}), context('en'))).toEqual([]);
        expect(planRefusalLines(null, context('en'))).toEqual([]);
    });
});
