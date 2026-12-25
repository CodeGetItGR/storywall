// Gives the focus to an element that doesn't take it by itself, only until it leaves or is pressed: one left focusable
// would also take it from a click on an empty place inside it, and the next Tab would start from its top.
export function focusOnce(element: HTMLElement | null): void {
    if (!element) return;
    const listening = new AbortController();
    const release = () => {
        listening.abort();
        element.removeAttribute('tabindex');
    };
    element.setAttribute('tabindex', '-1');
    element.addEventListener('blur', release, { signal: listening.signal });
    // On the way down, so nothing inside can keep the press to itself.
    element.addEventListener('pointerdown', release, { signal: listening.signal, capture: true });
    element.focus({ preventScroll: true });
}
