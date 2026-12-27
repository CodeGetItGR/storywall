import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { useCallback } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useScrollEdges } from '@/hooks/useScrollEdges';

vi.stubGlobal(
    'ResizeObserver',
    class {
        observe() {}
        disconnect() {}
    },
);

// jsdom has no layout: each item is 50px wide in a row that shows 100px.
function Row({ items }: { items: number }) {
    const { track, before, after } = useScrollEdges<HTMLUListElement>();
    const measured = useCallback(
        (element: HTMLUListElement | null) => {
            if (element) {
                Object.defineProperty(element, 'clientWidth', { configurable: true, get: () => 100 });
                Object.defineProperty(element, 'scrollWidth', { configurable: true, get: () => Math.max(100, element.children.length * 50) });
            }
            track(element);
        },
        [track],
    );
    return (
        <ul ref={measured} data-before={before} data-after={after}>
            {Array.from({ length: items }, (_, index) => (
                <li key={index} />
            ))}
        </ul>
    );
}

describe('useScrollEdges', () => {
    afterEach(cleanup);

    it('sees no more content when everything fits', () => {
        render(<Row items={2} />);
        expect(screen.getByRole('list')).toHaveAttribute('data-after', 'false');
    });

    it('sees an item that arrives after the row, though the row keeps its size', async () => {
        const view = render(<Row items={2} />);
        view.rerender(<Row items={3} />);
        await waitFor(() => expect(screen.getByRole('list')).toHaveAttribute('data-after', 'true'));
        view.rerender(<Row items={2} />);
        await waitFor(() => expect(screen.getByRole('list')).toHaveAttribute('data-after', 'false'));
    });
});
