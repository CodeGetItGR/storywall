import type { ModuleKey } from '@/lib/api/types';

// The modules another module brings with it. Mirrors IncludedModules in guestwall-be, which adds them on every save.
// Posts first: where two bring the same module, Posts is the one named.
export const INCLUDED_MODULES: Partial<Record<ModuleKey, ModuleKey[]>> = {
    posts: ['gallery', 'schedule'],
    save_my_date: ['schedule', 'rsvp'],
};

// The same keys in the same order, then what they bring.
export function withIncludedModules(keys: ModuleKey[]): ModuleKey[] {
    return [...new Set([...keys, ...keys.flatMap((key) => INCLUDED_MODULES[key] ?? [])])];
}

// The module on the plan that brings this one, null when none does.
export function bringerOf(key: ModuleKey, planKeys: ModuleKey[]): ModuleKey | null {
    return Object.keys(INCLUDED_MODULES).find((bringer) => planKeys.includes(bringer) && INCLUDED_MODULES[bringer]?.includes(key)) ?? null;
}
