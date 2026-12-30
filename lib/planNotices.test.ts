import { createTranslator, type Messages } from 'next-intl';
import { describe, expect, it } from 'vitest';

import { eventPlanFixture, extensionFixture } from '@/components/admin/__fixtures__/extensionPlans';
import type { CoverageOptionResponseDto, PlanTierResponseDto } from '@/lib/api/types';
import { affectsPaidEvents, hasNoExtension, lostUpgrades, type PlanNoticeContext, planNoticeLines, saveNoticeLines } from '@/lib/planNotices';
import el from '@/messages/el.json';
import en from '@/messages/en.json';

const ENABLED = ['posts', 'gallery', 'wishbook', 'stories'];

function length(priceAmountMinor: number, overrides: Partial<CoverageOptionResponseDto> = {}): CoverageOptionResponseDto {
    return { ...extensionFixture({ kind: 'INITIAL' }), id: `i${priceAmountMinor}`, priceAmountMinor, ...overrides };
}

const small = eventPlanFixture({ id: 'small', name: 'Small', moduleKeys: ['gallery', 'wishbook'], initialOptions: [length(2_900)] });
const big = eventPlanFixture({ id: 'big', name: 'Big', moduleKeys: ['posts', 'gallery'], initialOptions: [length(9_900)] });

describe('lostUpgrades', () => {
    const lost = (plan: PlanTierResponseDto, other: PlanTierResponseDto) =>
        lostUpgrades(plan, [plan, other], ENABLED).map(({ from, to, missing }) => [from.name, to.name, missing]);

    it('shows on both plans', () => {
        expect(lost(small, big)).toEqual([['Small', 'Big', ['wishbook']]]);
        expect(lost(big, small)).toEqual([['Small', 'Big', ['wishbook']]]);
    });

    it.each<[string, Partial<PlanTierResponseDto>]>([
        ['the dearer plan keeps every module', { moduleKeys: ['posts', 'gallery', 'wishbook'] }],
        ['they cost the same', { initialOptions: [length(2_900)] }],
        ['the other plan is hidden', { isPublic: false }],
        ['the other plan is archived', { isAssignable: false }],
        ['the other plan is for another event type', { eventTypeKey: 'BAPTISM' }],
        ['the other plan is in another currency', { priceCurrency: 'USD' }],
        ['the other plan has no length on sale', { initialOptions: [length(9_900, { active: false })] }],
    ])('has none when %s', (_name, overrides) => {
        expect(lost(small, { ...big, ...overrides })).toEqual([]);
    });

    it('reads the currency in any case, and leaves out a module that is switched off for everyone', () => {
        expect(lost(small, { ...big, priceCurrency: 'eur' })).toHaveLength(1);
        expect(lostUpgrades(small, [big], ['posts', 'gallery'])).toEqual([]);
    });

    it('compares the cheapest length on sale', () => {
        const cheaper = { ...big, initialOptions: [length(9_900), length(1_900), length(100, { active: false })] };
        expect(lost(small, cheaper)).toEqual([['Big', 'Small', ['posts']]]);
    });
});

describe('hasNoExtension', () => {
    it('counts only extensions on sale', () => {
        expect(hasNoExtension(eventPlanFixture())).toBe(true);
        expect(hasNoExtension(eventPlanFixture({ extensionOptions: [extensionFixture({ active: false })] }))).toBe(true);
        expect(hasNoExtension(eventPlanFixture({ extensionOptions: [extensionFixture()] }))).toBe(false);
    });
});

describe('affectsPaidEvents', () => {
    const before = eventPlanFixture({ paidEventCount: 2, moduleKeys: ['posts', 'schedule'], storageBytes: 1024, maxMembers: null });
    const after = (overrides: Partial<PlanTierResponseDto>) => affectsPaidEvents(before, { ...before, ...overrides });

    it('is true when a module goes or a limit drops', () => {
        expect(after({ moduleKeys: ['posts'] })).toBe(true);
        expect(after({ storageBytes: 512 })).toBe(true);
        expect(after({ maxMembers: 100 })).toBe(true);
    });

    it('leaves out the members of a plan that had no Posts, where the number meant nothing', () => {
        const wishes = { ...before, moduleKeys: ['wishbook'] };
        expect(affectsPaidEvents(wishes, { ...wishes, moduleKeys: ['wishbook', 'posts'], maxMembers: 80 })).toBe(false);
    });

    it('is false when a module comes, a limit rises or nothing changes', () => {
        expect(after({ moduleKeys: ['posts', 'schedule', 'gallery'] })).toBe(false);
        expect(after({ storageBytes: 2048 })).toBe(false);
        expect(after({ storageBytes: null })).toBe(false);
        expect(after({ name: 'Other' })).toBe(false);
    });

    it('compares the count in a module setting, where a missing one is unlimited', () => {
        const withCap = (maxSections?: number) => ({ ...before, moduleConfigs: { schedule: maxSections === undefined ? {} : { maxSections } } });
        expect(affectsPaidEvents(withCap(5), withCap(3))).toBe(true);
        expect(affectsPaidEvents(withCap(), withCap(3))).toBe(true);
        expect(affectsPaidEvents(withCap(3), withCap(5))).toBe(false);
        expect(affectsPaidEvents(withCap(3), withCap())).toBe(false);
    });

    it('is false without paid events, and when the server sends no count', () => {
        expect(affectsPaidEvents({ ...before, paidEventCount: 0 }, { ...before, moduleKeys: [] })).toBe(false);
        expect(affectsPaidEvents({ ...before, paidEventCount: undefined }, { ...before, moduleKeys: [] })).toBe(false);
    });
});

describe('the lines', () => {
    function context(locale: 'en' | 'el', plans: PlanTierResponseDto[]): PlanNoticeContext {
        const messages = locale === 'en' ? en : el;
        const modules = messages.Modules as unknown as Record<string, { name: string }>;
        return {
            t: createTranslator({ locale, messages: messages as Messages, namespace: 'AdminPage.plans' }),
            moduleName: (moduleKey) => modules[moduleKey].name,
            plans,
            enabledModuleKeys: ENABLED,
        };
    }

    it('says each notice in both languages, one and many', () => {
        const paid = { ...small, paidEventCount: 1 };
        const fewer = { ...paid, moduleKeys: ['gallery'] };
        const more = { ...small, moduleKeys: ['gallery', 'wishbook', 'stories'], paidEventCount: 4 };

        expect(planNoticeLines(small, context('en', [big]))).toEqual(['No upgrade from Small to Big. Missing: Wishbook.', 'No extension on sale.']);
        expect(planNoticeLines(small, context('el', [big]))).toEqual([
            'Δεν γίνεται αναβάθμιση από Small σε Big. Λείπει: Βιβλίο Ευχών.',
            'Δεν πωλείται παράταση.',
        ]);
        expect(planNoticeLines(more, context('el', [big]))[0]).toBe('Δεν γίνεται αναβάθμιση από Small σε Big. Λείπουν: Βιβλίο Ευχών, Ιστορίες.');
        expect(saveNoticeLines(paid, fewer, context('en', []))).toEqual(['No extension on sale.', 'This also changes 1 paid event.']);
        expect(saveNoticeLines(more, small, context('en', []))[1]).toBe('This also changes 4 paid events.');
        expect(saveNoticeLines(paid, fewer, context('el', []))[1]).toBe('Αλλάζει και 1 πληρωμένη εκδήλωση.');
        expect(saveNoticeLines(more, small, context('el', []))[1]).toBe('Αλλάζει και 4 πληρωμένες εκδηλώσεις.');
        expect(saveNoticeLines(paid, paid, context('en', []))).toEqual(['No extension on sale.']);
    });

    it('has none for an account plan', () => {
        expect(planNoticeLines(eventPlanFixture({ scope: 'ACCOUNT', eventTypeKey: null }), context('en', []))).toEqual([]);
    });
});
