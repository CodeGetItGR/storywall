import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCloseSheetOnPageTyping } from '@/hooks/useCloseSheetOnPageTyping';

function Page({ open, onClose }: { open: boolean; onClose: () => void }) {
    useCloseSheetOnPageTyping(open, onClose);
    return (
        <>
            <p contentEditable suppressContentEditableWarning data-testid="text">
                Eleni & Nikos
            </p>
            <div role="dialog">
                <input data-testid="field" />
            </div>
        </>
    );
}

function touch(coarse: boolean) {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: coarse && query === '(pointer: coarse)' }));
}

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe('useCloseSheetOnPageTyping', () => {
    it('closes the sheet when typing starts on the page on a phone or tablet', () => {
        touch(true);
        const onClose = vi.fn();
        const { getByTestId } = render(<Page open onClose={onClose} />);
        fireEvent.focusIn(getByTestId('text'));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('keeps it open for typing inside the sheet', () => {
        touch(true);
        const onClose = vi.fn();
        const { getByTestId } = render(<Page open onClose={onClose} />);
        fireEvent.focusIn(getByTestId('field'));
        expect(onClose).not.toHaveBeenCalled();
    });

    it('keeps it open with a mouse, and does nothing while closed', () => {
        touch(false);
        const onClose = vi.fn();
        const { getByTestId, rerender } = render(<Page open onClose={onClose} />);
        fireEvent.focusIn(getByTestId('text'));
        touch(true);
        rerender(<Page open={false} onClose={onClose} />);
        fireEvent.focusIn(getByTestId('text'));
        expect(onClose).not.toHaveBeenCalled();
    });
});
