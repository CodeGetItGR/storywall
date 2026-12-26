import { describe, expect, it } from 'vitest';

import { canRedo, canUndo, createHistory, edit, endGesture, PRINT_HISTORY_LIMIT, redo, undo } from '@/lib/printDesigns/history';

type Doc = { n: number };

describe('print history', () => {
    it('undoes and redoes one edit', () => {
        let h = createHistory<Doc>({ n: 0 });
        h = edit(h, (d) => {
            d.n = 1;
        });
        h = undo(h);
        expect(h.present.n).toBe(0);
        expect(canRedo(h)).toBe(true);
        h = redo(h);
        expect(h.present.n).toBe(1);
    });

    it('records a whole gesture as one step', () => {
        let h = createHistory<Doc>({ n: 0 });
        for (let i = 1; i <= 30; i++)
            h = edit(
                h,
                (d) => {
                    d.n = i;
                },
                { gesture: true },
            );
        h = endGesture(h);
        expect(h.past).toHaveLength(1);
        h = undo(h);
        expect(h.present.n).toBe(0);
    });

    it('keeps at most 100 steps', () => {
        let h = createHistory<Doc>({ n: 0 });
        for (let i = 1; i <= PRINT_HISTORY_LIMIT + 20; i++)
            h = edit(h, (d) => {
                d.n = i;
            });
        expect(h.past).toHaveLength(PRINT_HISTORY_LIMIT);
        while (canUndo(h)) h = undo(h);
        expect(h.present.n).toBe(20);
    });

    it('drops the redo steps after a new edit and ignores no-op edits', () => {
        let h = createHistory<Doc>({ n: 0 });
        h = edit(h, (d) => {
            d.n = 1;
        });
        h = undo(h);
        h = edit(h, (d) => {
            d.n = 2;
        });
        expect(canRedo(h)).toBe(false);
        expect(edit(h, () => {})).toBe(h);
    });
});
