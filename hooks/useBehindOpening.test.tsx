import { useCallback } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useBehindOpening } from '@/hooks/useBehindOpening';

// Without act, which would run every effect before anybody can look.
function Page() {
    const { page, isWaiting, isOver, open, end } = useBehindOpening(true);
    // As the opening does, from a clock: in a press of its own React would run every effect at once.
    const endLater = useCallback(() => void setTimeout(end), [end]);
    return (
        <>
            <div ref={page} role="group" data-waiting={isWaiting} />
            {!isOver && (
                <button type="button" autoFocus onClick={open} onDoubleClick={endLater}>
                    Open
                </button>
            )}
        </>
    );
}

let root: Root;
let host: HTMLElement;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
    host = document.body.appendChild(document.createElement('div'));
    root = createRoot(host);
    root.render(<Page />);
});
afterEach(() => {
    root.unmount();
    host.remove();
    vi.unstubAllGlobals();
});

const button = () => vi.waitFor(() => host.querySelector('button')!.closest('button')!);

describe('useBehindOpening', () => {
    it('lets the page come in as soon as the opening opens', async () => {
        (await button()).click();
        await vi.waitFor(() => expect(host.querySelector('[role=group]')).toHaveAttribute('data-waiting', 'false'));
    });

    // Between the two it was nowhere, and a Tab pressed then went astray.
    it('gives the page the focus in the moment the opening leaves', async () => {
        const opening = await button();
        const focused: (Element | null)[] = [];
        const leaving = new MutationObserver(() => focused.push(document.activeElement));
        leaving.observe(host, { childList: true });
        opening.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        await vi.waitFor(() => expect(focused).toHaveLength(1));
        leaving.disconnect();
        expect(focused[0]).toBe(host.querySelector('[role=group]'));
    });
});
