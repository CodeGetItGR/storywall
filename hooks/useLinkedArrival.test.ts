import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { useLinkedArrival } from '@/hooks/useLinkedArrival';

const address = vi.hoisted(() => ({ search: '' }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(address.search), usePathname: () => '/', useRouter: () => ({}) }));

it.each([
    ['', false],
    ['mode=invitation', false],
    ['section=rsvp', true],
    ['post=p1', true],
])('?%s: came by a link to one part of the page: %s', (search, expected) => {
    address.search = search;
    const { result, rerender } = renderHook(() => useLinkedArrival());
    expect(result.current).toBe(expected);
    // The page takes the section out of its address as soon as it opens.
    address.search = '';
    rerender();
    expect(result.current).toBe(expected);
});
