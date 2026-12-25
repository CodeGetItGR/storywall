// Gives the focus to an element that doesn't take it by itself, only until it leaves: one left focusable would also take
// it from a click on an empty place, and the next Tab would start from its top.
export function focusOnce(element: HTMLElement | null): void {
    if (!element) return;
    element.setAttribute('tabindex', '-1');
    element.addEventListener('blur', () => element.removeAttribute('tabindex'), { once: true });
    element.focus({ preventScroll: true });
}
