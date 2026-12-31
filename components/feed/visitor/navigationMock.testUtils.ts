import { act } from '@testing-library/react';
import { useSyncExternalStore } from 'react';
import { vi } from 'vitest';

// On its own: a module that a mock of next/navigation loads can't load next/navigation itself.
// Next's router, as far as these pages use it: its hooks follow the address.
const listeners = new Set<() => void>();
const follow = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};
const tell = () => act(() => listeners.forEach((listener) => listener()));
for (const change of ['replaceState', 'pushState'] as const) {
    const original = window.history[change].bind(window.history);
    window.history[change] = (...entry) => {
        original(...entry);
        // After the caller's own work, as Next does.
        queueMicrotask(tell);
    };
}
window.addEventListener('popstate', tell);
export const router = { push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), refresh: vi.fn() };
export const navigationMock = {
    useRouter: () => router,
    usePathname: () => useSyncExternalStore(follow, () => window.location.pathname),
    useSearchParams: () => new URLSearchParams(useSyncExternalStore(follow, () => window.location.search)),
    useParams: () => ({}),
};
