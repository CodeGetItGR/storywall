import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { eventPlanFixture } from '@/components/admin/__fixtures__/extensionPlans';
import { type PlanCreateDraft, usePlanCreateSave } from '@/hooks/usePlanCreateSave';
import type { ModuleKey, PlanScope } from '@/lib/api/types';
import { storedModules } from '@/lib/includedModules';

vi.mock('@refinedev/core', () => ({ useInvalidate: () => vi.fn().mockResolvedValue(undefined) }));
vi.mock('@/hooks/useAppConfig', async (importOriginal) => ({ ...(await importOriginal<object>()), invalidatePublicConfig: vi.fn() }));
vi.mock('@/lib/api/client', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    api: {
        post: (path: string, body: unknown) => send('POST', path, body),
        patch: (path: string, body: unknown) => send('PATCH', path, body),
        put: (path: string, body: unknown) => send('PUT', path, body),
    },
}));

const PLANS = '/api/admin/plan-tiers';
const PLAN = `${PLANS}/plan-1`;
const saved = eventPlanFixture({ id: 'plan-1', isPublic: false });

const requests: Array<[method: string, path: string, body?: unknown]> = [];
// The place in the list of the request the server refuses.
let refused: number | null = null;
// What the plan holds. A new one starts with Posts.
let modulesOnPlan: ModuleKey[] = [];

async function send(method: string, path: string, body?: unknown) {
    requests.push([method, path, body]);
    if (requests.length - 1 === refused) throw new Error('refused');
    if (method !== 'PUT') return saved;
    const { moduleKeys } = body as { moduleKeys: ModuleKey[] };
    const stored = storedModules(modulesOnPlan, moduleKeys);
    modulesOnPlan = stored;
    return { ...saved, moduleKeys: stored };
}

const saveDurations = vi.fn();

function draft(overrides: Partial<PlanCreateDraft> = {}, fields: Record<string, string> = {}): PlanCreateDraft {
    const formData = new FormData();
    for (const [name, value] of Object.entries({ code: 'classic', name: 'Classic', priceCurrency: 'eur', ...fields })) formData.set(name, value);
    return {
        formData,
        visibility: 'LIVE',
        eventTypeKey: 'WEDDING',
        sortOrder: 3,
        isGiftable: true,
        limits: { storageBytes: null, maxMembers: 80 },
        moduleKeys: ['posts', 'gallery', 'schedule'],
        ...overrides,
    };
}

function wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>;
}

function renderSave(scope: PlanScope = 'EVENT') {
    const { result } = renderHook(() => usePlanCreateSave({ scope, saveDurations }), { wrapper });
    const save = async (toSave: PlanCreateDraft) => {
        let done: boolean | undefined;
        await act(async () => {
            done = await result.current.save(toSave);
        });
        return done;
    };
    return { result, save };
}

beforeEach(() => {
    requests.length = 0;
    refused = null;
    modulesOnPlan = ['posts', 'gallery', 'schedule'];
    saveDurations.mockReset().mockImplementation((planId: string) => send('LENGTHS', planId));
});

describe('usePlanCreateSave', () => {
    it('saves the plan hidden, then its lengths and modules, and puts it on sale last', async () => {
        const { save } = renderSave();
        expect(await save(draft())).toBe(true);
        expect(requests).toEqual([
            [
                'POST',
                PLANS,
                expect.objectContaining({
                    code: 'CLASSIC',
                    name: 'Classic',
                    scope: 'EVENT',
                    eventTypeKey: 'WEDDING',
                    sortOrder: 3,
                    priceCurrency: 'EUR',
                    storageBytes: null,
                    maxMembers: 80,
                    isGiftable: true,
                    isPublic: false,
                    isAssignable: true,
                    isDefault: false,
                }),
            ],
            ['LENGTHS', 'plan-1', undefined],
            ['PUT', `${PLAN}/modules`, { moduleKeys: ['posts', 'gallery', 'schedule'] }],
            ['PATCH', PLAN, { isPublic: true, isAssignable: true }],
        ]);
    });

    it.each([
        ['the lengths fail', 1],
        ['the modules fail', 2],
        ['going on sale is refused', 3],
    ])('stops when %s, and sends the fields again the next time', async (_name, index) => {
        const { result, save } = renderSave();
        refused = index;
        expect(await save(draft())).toBe(false);
        expect(requests).toHaveLength(index + 1);
        expect(result.current.savedPlan?.id).toBe('plan-1');
        expect(result.current.error).toEqual(new Error('refused'));

        requests.length = 0;
        refused = null;
        expect(await save(draft({ limits: { storageBytes: 1024, maxMembers: 80 } }, { name: 'Classic plus' }))).toBe(true);
        expect(requests.map(([method, path]) => [method, path])).toEqual([
            ['PATCH', PLAN],
            ['LENGTHS', 'plan-1'],
            ['PUT', `${PLAN}/modules`],
            ['PATCH', PLAN],
        ]);
        expect(requests[0][2]).toMatchObject({ name: 'Classic plus', storageBytes: 1024, isPublic: false, isAssignable: true });
        expect(result.current.error).toBeNull();
    });

    it('makes the plan anew when the first request failed', async () => {
        const { result, save } = renderSave();
        refused = 0;
        expect(await save(draft())).toBe(false);
        expect(requests).toHaveLength(1);
        expect(result.current.savedPlan).toBeNull();

        refused = null;
        await save(draft());
        expect(requests[1].slice(0, 2)).toEqual(['POST', PLANS]);
    });

    it('sends the modules even when none is ticked', async () => {
        const { save } = renderSave();
        await save(draft({ moduleKeys: [] }));
        expect(requests[2]).toEqual(['PUT', `${PLAN}/modules`, { moduleKeys: [] }]);
    });

    // Taking the new plan's own Posts off takes Schedule along, so the server must be asked again to judge what was ticked.
    it('sends the modules once more when the plan lost one that was ticked', async () => {
        const { save } = renderSave();
        await save(draft({ moduleKeys: ['gallery', 'schedule'] }));
        const modules = ['PUT', `${PLAN}/modules`, { moduleKeys: ['gallery', 'schedule'] }];
        expect(requests.slice(2)).toEqual([modules, modules, ['PATCH', PLAN, { isPublic: true, isAssignable: true }]]);
    });

    it('sends nothing after the modules for a plan that stays hidden, unless it is the default', async () => {
        const { save } = renderSave();
        await save(draft({ visibility: 'HIDDEN' }));
        expect(requests).toHaveLength(3);

        await save(draft({ visibility: 'HIDDEN' }, { isDefault: 'on' }));
        expect(requests.at(-1)).toEqual(['PATCH', PLAN, { isPublic: false, isAssignable: true, isDefault: true }]);
    });

    it('sends an account plan its price, and no lengths or modules', async () => {
        const { save } = renderSave('ACCOUNT');
        await save(draft({ eventTypeKey: null, moduleKeys: [] }, { price: '19' }));
        expect(requests.map(([method]) => method)).toEqual(['POST', 'PATCH']);
        expect(requests[0][2]).toMatchObject({ scope: 'ACCOUNT', priceAmountMinor: 1_900 });
        expect(requests[0][2]).not.toHaveProperty('eventTypeKey');
        expect(requests[0][2]).not.toHaveProperty('maxMembers');
    });

    it('keeps a plan out of a form that was closed while it was saving', async () => {
        const { result } = renderSave();
        let release: () => void = () => {};
        saveDurations.mockImplementation(() => new Promise<void>((resolve) => (release = resolve)));

        let saving: Promise<boolean> | undefined;
        await act(async () => {
            saving = result.current.save(draft());
        });
        await vi.waitFor(() => expect(saveDurations).toHaveBeenCalled());
        act(() => result.current.reset());
        await act(async () => {
            release();
            expect(await saving).toBe(false);
        });
        expect(result.current.savedPlan).toBeNull();
        expect(result.current.isSaving).toBe(false);
    });
});
