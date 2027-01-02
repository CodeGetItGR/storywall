import { act, cleanup, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import { useOnlyPressable } from '@/hooks/useOnlyPressable';

afterEach(cleanup);

function Box({ hasTool, enabled = true }: { hasTool: boolean; enabled?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    useOnlyPressable(ref, '[data-tool]', enabled);
    return (
        <div ref={ref}>
            <a href="#map">map</a>
            <section>
                <button type="button">open</button>
                {hasTool && (
                    <span data-tool="">
                        <button type="button">zoom</button>
                    </span>
                )}
            </section>
        </div>
    );
}

const isInert = (text: string) => screen.getByText(text).closest('[inert]') !== null;

describe('useOnlyPressable', () => {
    it('leaves only the tools to press', () => {
        render(<Box hasTool />);
        expect([isInert('map'), isInert('open'), isInert('zoom')]).toEqual([true, true, false]);
    });

    it('follows the tools as they come and go', async () => {
        const { rerender } = render(<Box hasTool={false} />);
        expect([isInert('map'), isInert('open')]).toEqual([true, true]);
        await act(async () => rerender(<Box hasTool />));
        expect([isInert('open'), isInert('zoom')]).toEqual([true, false]);
        await act(async () => rerender(<Box hasTool={false} />));
        expect(isInert('open')).toBe(true);
    });

    it('takes its marks back when it is turned off', () => {
        const { rerender } = render(<Box hasTool />);
        rerender(<Box hasTool enabled={false} />);
        expect([isInert('map'), isInert('open'), isInert('zoom')]).toEqual([false, false, false]);
    });
});
