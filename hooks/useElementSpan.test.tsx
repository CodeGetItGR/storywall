import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useElementSpan } from './useElementSpan';

const watched: Element[] = [];
let resized: () => void = () => undefined;

vi.stubGlobal(
    'ResizeObserver',
    class {
        constructor(run: () => void) {
            resized = run;
        }
        observe(element: Element) {
            watched.push(element);
        }
        disconnect() {}
    },
);

function Column() {
    const { ref, span } = useElementSpan();
    return (
        <div data-testid="room">
            <div ref={ref} data-testid="column">
                {span ? `${span.left} ${span.width}` : 'none'}
            </div>
        </div>
    );
}

describe('useElementSpan', () => {
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        watched.length = 0;
    });

    // The feed's column keeps its width when the right sidebar appears beside it, and only moves.
    it('follows a column that moves without changing width', () => {
        const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(300, 0, 672, 40));
        render(<Column />);
        expect(screen.getByTestId('column')).toHaveTextContent('300 672');
        expect(watched).toContain(screen.getByTestId('room'));
        rect.mockReturnValue(new DOMRect(150, 0, 672, 40));
        act(() => resized());
        expect(screen.getByTestId('column')).toHaveTextContent('150 672');
    });
});
