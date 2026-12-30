import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useCoHostCapacity } from '@/hooks/useCoHostCapacity';
import { eventPlan } from '@/lib/__fixtures__/eventPlans';

vi.mock('next-intl', () => ({
    useTranslations: () => (key: string, values?: object) => (values ? `${key}:${JSON.stringify(values)}` : key),
}));

const plan = (code: string, maxCoHosts?: number) =>
    eventPlan(code, ['posts', 'co_hosts'], { moduleConfigs: { co_hosts: maxCoHosts === undefined ? {} : { maxCoHosts } } });
const hosts = [{ displayOrder: 0 }, { displayOrder: 1 }] as never;
const options = (...codes: string[]) => codes.map((planTierCode) => ({ planTierCode })) as never;

describe('useCoHostCapacity', () => {
    const plans = [plan('SAME', 1), plan('MORE', 3), plan('OPEN')];
    const notice = (...codes: string[]) =>
        renderHook(() => useCoHostCapacity(hosts, plan('NOW', 1), { options: options(...codes), plans }, undefined)).result.current.fullNotice;

    it('names the first upgrade with more co-hosts', () => {
        expect(notice('SAME', 'MORE', 'OPEN')).toBe('fullWithUpgrade:{"plan":"MORE","count":3}');
        expect(notice('SAME', 'OPEN')).toBe('fullWithUnlimitedUpgrade:{"plan":"OPEN"}');
    });

    it('names none when no upgrade has more', () => {
        expect(notice('SAME')).toBe('full');
        expect(notice()).toBe('full');
    });
});
