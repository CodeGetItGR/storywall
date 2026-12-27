import { describe, expect, it } from 'vitest';

import { longhands } from '@/lib/designs/compile/shorthands';

const written = (property: string, value: string) => Object.fromEntries(longhands([property, value]));

describe('longhands', () => {
    it.each([
        ['3px', ['3px', '3px', '3px', '3px']],
        ['0 auto', ['0', 'auto', '0', 'auto']],
        ['1px 2px 3px', ['1px', '2px', '3px', '2px']],
        ['1px 2px 3px calc(1em + 2px)', ['1px', '2px', '3px', 'calc(1em + 2px)']],
        ['inherit', ['inherit', 'inherit', 'inherit', 'inherit']],
    ])('writes margin: %s side by side', (value, [top, right, bottom, left]) => {
        expect(written('margin', value)).toEqual({ 'margin-top': top, 'margin-right': right, 'margin-bottom': bottom, 'margin-left': left });
    });

    it('writes a font part by part, and says what a font leaves out', () => {
        expect(written('font', '800 30px/1.2 var(--title-font)')).toEqual({
            'font-style': 'normal',
            'font-variant': 'normal',
            'font-weight': '800',
            'font-stretch': 'normal',
            'font-size': '30px',
            'line-height': '1.2',
            'font-family': 'var(--title-font)',
        });
        expect(written('font', 'oblique 10deg small-caps condensed clamp(20px,5cqw,40px) var(--body-font)')).toMatchObject({
            'font-style': 'oblique 10deg',
            'font-variant': 'small-caps',
            'font-weight': 'normal',
            'font-stretch': 'condensed',
            'font-size': 'clamp(20px,5cqw,40px)',
            'line-height': 'normal',
        });
        expect(written('font', 'inherit')).toMatchObject({ 'font-size': 'inherit', 'line-height': 'inherit', 'font-family': 'inherit' });
    });

    // A variable may hold more than one part.
    it.each([
        ['margin', 'var(--space)'],
        ['font', 'var(--look) var(--title-font)'],
        ['margin-top', '3px'],
        ['color', 'red'],
    ])('leaves %s: %s as it is', (property, value) => {
        expect(longhands([property, value])).toEqual([[property, value]]);
    });
});
