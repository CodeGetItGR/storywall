import { createTranslator } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { COMBINATION_PLANS, eventPlan, PRODUCTION_PLANS, TABLE_PLANS } from '@/lib/__fixtures__/eventPlans';
import { planDisplayName, planNameList, planShortName } from '@/lib/planNames';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const copyOf = (locale: 'el' | 'en') => {
    const t = createTranslator({ locale, messages: locale === 'el' ? el : en, namespace: 'PlanNames' });
    return {
        product: (product: string) => t(`products.${product}` as 'products.FEED'),
        sized: (product: string, count: number) => t('sized', { product, count }),
    };
};
const names = (locale: 'el' | 'en') => TABLE_PLANS.map((plan) => planDisplayName(plan, copyOf(locale)));

describe('planDisplayName', () => {
    it('builds the name of a price table plan from its product and guests', () => {
        expect(names('en')).toEqual([
            'Digital invitation',
            'Social Feed, up to 100 guests',
            'Social Feed, up to 200 guests',
            'Social Feed, up to 300 guests',
            'QR Photo Upload',
            'Digital guest book',
            'QR + guest book',
            'All four together, up to 100 guests',
            'All four together, up to 200 guests',
            'All four together, up to 300 guests',
        ]);
    });

    it('does so in Greek too', () => {
        expect(names('el').slice(0, 2)).toEqual(['Ηλεκτρονικό προσκλητήριο', 'Social Feed, έως 100 καλεσμένοι']);
        expect(names('el').slice(4, 8)).toEqual(['QR Photo Upload', 'Ψηφιακό ευχολόγιο', 'QR + ευχολόγιο', 'Και τα 4 μαζί, έως 100 καλεσμένοι']);
    });

    it('names a combination by what it brings together', () => {
        const combinations = COMBINATION_PLANS.filter((plan) => !TABLE_PLANS.includes(plan));
        expect(combinations.map((plan) => planDisplayName(plan, copyOf('en')))).toEqual([
            'Invitation + QR',
            'Invitation + guest book',
            'Invitation + QR + guest book',
        ]);
        expect(planDisplayName(combinations[2], copyOf('el'))).toBe('Προσκλητήριο + QR + ευχολόγιο');
    });

    it('names no guests on a plan that takes none, or has no limit', () => {
        expect(planDisplayName(eventPlan('Q', ['gallery'], { product: 'QR', maxMembers: 10 }), copyOf('en'))).toBe('QR Photo Upload');
        expect(planDisplayName(eventPlan('F', ['posts'], { product: 'FEED', maxMembers: null }), copyOf('en'))).toBe('Social Feed');
    });

    it('keeps the typed name of a plan made by hand', () => {
        expect(PRODUCTION_PLANS.map((plan) => planDisplayName(plan, copyOf('en')))).toEqual(PRODUCTION_PLANS.map((plan) => plan.name));
        expect(planDisplayName(eventPlan('X', ['posts'], { product: null, name: 'Story' }), copyOf('en'))).toBe('Story');
    });
});

describe('planShortName', () => {
    it('leaves the guests out, for a line that shows them itself', () => {
        expect(planShortName(TABLE_PLANS[1], copyOf('en'))).toBe('Social Feed');
        expect(planShortName(PRODUCTION_PLANS[0], copyOf('en'))).toBe(PRODUCTION_PLANS[0].name);
    });
});

describe('planNameList', () => {
    it('names each product and each typed name once', () => {
        const plans = [...TABLE_PLANS, eventPlan('A', ['posts'], { name: 'START' }), eventPlan('B', ['posts'], { name: 'START' })];
        expect(planNameList(plans, copyOf('en'))).toBe(
            'Digital invitation, Social Feed, QR Photo Upload, Digital guest book, QR + guest book, All four together, START',
        );
    });
});
