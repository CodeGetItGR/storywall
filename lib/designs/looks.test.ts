import { expect, it } from 'vitest';

import type { DesignNode } from '@/lib/designs/format';
import { looksOf } from '@/lib/designs/looks';

const looks = (...kinds: string[]) => kinds.map((kind): DesignNode => ({ tag: 'div', marks: { item: kind } }));
const items = (...kinds: (string | undefined)[]) => kinds.map((kind, index) => ({ id: `${index}`, texts: {}, kind }));

it('gives an item the look of its kind, and lets the plain ones take turns among the rest', () => {
    expect(looksOf(items(undefined, undefined, undefined), looks('', ''))).toEqual([0, 1, 0]);
    expect(looksOf(items('ceremony', 'reception', undefined), looks('ceremony', 'reception', ''))).toEqual([0, 1, 2]);
    expect(looksOf(items(undefined, 'ceremony', undefined, 'party', undefined), looks('', 'ceremony', ''))).toEqual([0, 1, 2, 0, 2]);
    // No look has an empty kind of its own.
    expect(looksOf(items(''), looks('ceremony', ''))).toEqual([1]);
});

// The compiler refuses this one.
it('shows an item something when a list has only looks for other kinds', () => {
    expect(looksOf(items('party', 'ceremony', undefined), looks('welcome', 'ceremony'))).toEqual([0, 1, 1]);
});

// A new wish stands in front of the others, and each of them keeps its colour.
it('gives an item with a turn of its own the look of that turn', () => {
    const turns = [4, 3, 2, 1].map((turn) => ({ id: `${turn}`, texts: {}, turn }));
    expect(looksOf(turns, looks('', '', ''))).toEqual([1, 0, 2, 1]);
    expect(looksOf([{ id: 'x', texts: {}, turn: 1 }, ...items(undefined, 'party')], looks('party', '', ''))).toEqual([2, 1, 0]);
    // What comes before the first one has the last look, and so on backwards.
    const before = [-4, -3, -2, -1, 0].map((turn) => ({ id: `${turn}`, texts: {}, turn }));
    expect(looksOf(before, looks('', '', ''))).toEqual([2, 0, 1, 2, 0]);
});
