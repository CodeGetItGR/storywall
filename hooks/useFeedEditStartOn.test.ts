import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { useFeedEditStartOn } from '@/hooks/useFeedEditStartOn';

function setup() {
    return renderHook(() => {
        const [editing, setEditing] = useState(false);
        const start = useFeedEditStartOn(() => setEditing(true), editing);
        return { ...start, editing, finish: () => setEditing(false), startPlain: () => setEditing(true) };
    });
}

describe('useFeedEditStartOn', () => {
    it.each(['cover', 'theme'] as const)('starts edit mode on the %s, and plainly after it ends', (place) => {
        const { result } = setup();
        expect(result.current.startOn).toBeNull();

        act(() => result.current.startEditingOn(place));
        expect(result.current.editing).toBe(true);
        expect(result.current.startOn).toBe(place);

        act(() => result.current.finish());
        expect(result.current.startOn).toBeNull();

        act(() => result.current.startPlain());
        expect(result.current.editing).toBe(true);
        expect(result.current.startOn).toBeNull();
    });
});
