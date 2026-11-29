import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { useFeedEditCoverStart } from '@/hooks/useFeedEditCoverStart';

function setup() {
    return renderHook(() => {
        const [editing, setEditing] = useState(false);
        const start = useFeedEditCoverStart(() => setEditing(true), editing);
        return { ...start, editing, finish: () => setEditing(false), startPlain: () => setEditing(true) };
    });
}

describe('useFeedEditCoverStart', () => {
    it("starts edit mode on the cover from the empty top, and plainly after it ends", () => {
        const { result } = setup();
        expect(result.current.startOnCover).toBe(false);

        act(() => result.current.startCoverEditing());
        expect(result.current.editing).toBe(true);
        expect(result.current.startOnCover).toBe(true);

        act(() => result.current.finish());
        expect(result.current.startOnCover).toBe(false);

        act(() => result.current.startPlain());
        expect(result.current.editing).toBe(true);
        expect(result.current.startOnCover).toBe(false);
    });
});
