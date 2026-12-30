import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ScrollRow } from '@/components/site/shared/ScrollRow';

class FakeObserver {
    observe() {}
    disconnect() {}
}

function mount(overflowX: string, content: number) {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(content);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    render(
        <>
            <h2 id="name">Extras</h2>
            <ScrollRow labelledBy="name" style={{ overflowX } as React.CSSProperties}>
                <li>One</li>
            </ScrollRow>
        </>,
    );
    return screen.getByRole('list', { name: 'Extras' });
}

beforeEach(() => vi.stubGlobal('ResizeObserver', FakeObserver));

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('ScrollRow', () => {
    it('is a stop for the keyboard while it scrolls', () => {
        expect(mount('auto', 500)).toHaveAttribute('tabindex', '0');
    });

    it('is no stop when everything fits', () => {
        expect(mount('auto', 300)).not.toHaveAttribute('tabindex');
    });

    it('is no stop when what does not fit cannot be scrolled', () => {
        expect(mount('visible', 500)).not.toHaveAttribute('tabindex');
    });
});
