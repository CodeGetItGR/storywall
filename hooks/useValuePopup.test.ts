import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';

import { useValuePopup } from '@/hooks/useValuePopup';

it('keeps one popup open at a time (KAN-326)', () => {
    const a = renderHook(() => useValuePopup());
    const b = renderHook(() => useValuePopup());
    const button = document.createElement('button');

    act(() => a.result.current.open(button));
    expect(a.result.current.isOpen).toBe(true);
    expect(a.result.current.anchor).toBe(button);

    act(() => b.result.current.open(button));
    expect(a.result.current.isOpen).toBe(false);
    expect(b.result.current.isOpen).toBe(true);

    act(() => b.result.current.close());
    expect(b.result.current.isOpen).toBe(false);
});
