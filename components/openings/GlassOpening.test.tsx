import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GlassOpening } from '@/components/openings/GlassOpening';
import type { OpeningLook } from '@/lib/openings/openingLook';

const look = { paper: '#ffffff', ink: '#000000', glassInk: '#000000', titleFont: 'serif', page: { color: '#ffffff', picture: null, wash: null } };

afterEach(cleanup);

describe('GlassOpening', () => {
    // Skip fades these one by one: opacity on anything around the frost would take its blur at once.
    it('marks everything it draws to be faded by itself, with nothing marked around the frost', () => {
        const { container } = render(
            <GlassOpening
                look={look as OpeningLook}
                title="Μαρία & Γιώργος"
                mark={{ kind: 'heart' }}
                date=""
                size={{ width: 375, height: 812 }}
                hint="hint"
                tap={null}
                onEnd={vi.fn()}
            />,
        );
        const frost = container.querySelector('.opening-frost')!;
        const parts = Array.from(container.firstElementChild!.children);

        expect(frost.hasAttribute('data-fades')).toBe(true);
        expect(frost.parentElement!.closest('[data-fades]')).toBeNull();
        expect(parts.filter((part) => !part.hasAttribute('data-fades'))).toEqual([]);
        expect(screen.getByText('hint').closest('[data-fades]')).not.toBeNull();
    });
});
