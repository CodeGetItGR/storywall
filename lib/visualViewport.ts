const NON_TYPING_INPUT_TYPES = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit']);

export interface VisualViewportMetrics {
    height: number;
    // The visible height at the page's unzoomed size: shrinks for the keyboard, not for a pinch zoom.
    pageHeight: number;
    offsetTop: number;
    bottomInset: number;
    centerY: number;
}

export function isTypingControl(element: Element | null): element is HTMLElement {
    if (!(element instanceof HTMLElement) || element.getAttribute('inputmode') === 'none') return false;
    if (element instanceof HTMLTextAreaElement || element.isContentEditable) return true;
    return element instanceof HTMLInputElement && !NON_TYPING_INPUT_TYPES.has(element.type);
}

export function getVisualViewportMetrics(
    layoutHeight: number,
    viewport: Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>,
    typingControlFocused: boolean,
): VisualViewportMetrics {
    const height = Math.round(viewport.height);
    const pageHeight = Math.round(viewport.height * viewport.scale);
    const offsetTop = Math.round(viewport.offsetTop);
    const obscuredHeight = Math.max(0, Math.round(layoutHeight - viewport.height - viewport.offsetTop));
    const bottomInset = typingControlFocused && obscuredHeight >= 80 ? obscuredHeight : 0;

    return {
        height,
        pageHeight,
        offsetTop,
        bottomInset,
        centerY: Math.round(viewport.offsetTop + viewport.height / 2),
    };
}

// How much of the page is seen, at its unzoomed size: what the on-screen keyboard takes is not.
export function shownPageSize(): { width: number; height: number } {
    const viewport = window.visualViewport;
    return { width: window.innerWidth, height: viewport ? Math.round(viewport.height * viewport.scale) : window.innerHeight };
}

// The least height a phone keyboard takes; a browser's own bars coming and going take less.
const KEYBOARD_MIN_HEIGHT = 120;

type PageSize = ReturnType<typeof shownPageSize>;

// What was seen of the page so far at its width. full: the most, which is without the keyboard; null when the phone was
// turned with the keyboard open, so that was never seen. least: with it.
export type KeyboardSeen = { width: number; full: number | null; least: number; open: boolean };

export const keyboardClosed = ({ width, height }: PageSize): KeyboardSeen => ({ width, full: height, least: height, open: false });

// Whether the phone keyboard is open once this much of the page is seen.
export function keyboardAfter(seen: KeyboardSeen, now: PageSize): KeyboardSeen {
    if (now.width !== seen.width) return { ...keyboardClosed(now), full: seen.open ? null : now.height, open: seen.open };
    const least = Math.min(seen.least, now.height);
    const full = seen.full === null ? (now.height - least >= KEYBOARD_MIN_HEIGHT ? now.height : null) : Math.max(seen.full, now.height);
    return { width: now.width, full, least, open: full === null || full - now.height >= KEYBOARD_MIN_HEIGHT };
}

// Below this the page counts as unzoomed; browsers report 1 with float noise.
const PINCH_ZOOM_MIN_SCALE = 1.01;

export function isPinchZoomed(viewport: Pick<VisualViewport, 'scale'>): boolean {
    return viewport.scale >= PINCH_ZOOM_MIN_SCALE;
}

// Fixed elements are laid out against the layout viewport, so a pinch zoom
// magnifies them with the page. This box covers the visible part of the page
// at its unzoomed screen size: pin chrome to its edges to keep it full size.
// Null when the page isn't pinch-zoomed.
export function getPinchZoomBox(
    viewport: Pick<VisualViewport, 'scale' | 'width' | 'height' | 'offsetLeft' | 'offsetTop'>,
): { width: number; height: number; transform: string } | null {
    if (!isPinchZoomed(viewport)) return null;

    return {
        width: viewport.width * viewport.scale,
        height: viewport.height * viewport.scale,
        transform: `translate(${viewport.offsetLeft}px, ${viewport.offsetTop}px) scale(${1 / viewport.scale})`,
    };
}

// The window's size as if not pinch-zoomed: iOS Safari gives the zoomed-in size in innerWidth and innerHeight.
export function getUnzoomedSize({
    innerWidth,
    innerHeight,
    visualViewport,
}: {
    innerWidth: number;
    innerHeight: number;
    visualViewport?: Pick<VisualViewport, 'width' | 'height' | 'scale'> | null;
}): { width: number; height: number } {
    if (!visualViewport) return { width: innerWidth, height: innerHeight };
    const { width, height, scale } = visualViewport;
    return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
