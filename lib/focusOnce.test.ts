import { afterEach, describe, expect, it } from 'vitest';

import { focusOnce } from '@/lib/focusOnce';

afterEach(() => {
    document.body.innerHTML = '';
});

function focused() {
    const element = document.createElement('div');
    element.innerHTML = '<p>an empty place</p>';
    document.body.append(element);
    focusOnce(element);
    expect(document.activeElement).toBe(element);
    return element;
}

// Puts the attribute back by hand: a listener still there would take it away again.
function expectNoListenerLeft(element: HTMLElement) {
    element.setAttribute('tabindex', '-1');
    element.focus();
    element.querySelector('p')?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    element.blur();
    expect(element.getAttribute('tabindex')).toBe('-1');
}

describe('focusOnce', () => {
    it('leaves the element focusable only until it loses the focus', () => {
        const element = focused();
        element.blur();
        expect(element).not.toHaveAttribute('tabindex');
        expectNoListenerLeft(element);
    });

    // A click on an empty place inside it causes no blur, and the next Tab would start from its top.
    it('stops at a press inside it too', () => {
        const element = focused();
        element.querySelector('p')?.dispatchEvent(new Event('pointerdown', { bubbles: true }));
        expect(element).not.toHaveAttribute('tabindex');
        expectNoListenerLeft(element);
    });

    it('does nothing without an element', () => {
        expect(() => focusOnce(null)).not.toThrow();
    });
});
