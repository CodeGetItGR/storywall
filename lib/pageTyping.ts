// Phones and tablets: a touch screen, whose keyboard covers most of the screen while one types.
export const TOUCH_SCREEN = '(pointer: coarse)';

// Inputs that take typing (a checkbox or a colour circle opens no keyboard).
const NO_KEYBOARD = new Set(['button', 'checkbox', 'color', 'file', 'hidden', 'image', 'radio', 'range', 'reset', 'submit']);

function opensKeyboard(element: Element): boolean {
    if (element instanceof HTMLTextAreaElement) return true;
    if (element instanceof HTMLInputElement) return !NO_KEYBOARD.has(element.type);
    // A text being typed on the page (Tiptap): editable itself or inside an editable.
    return element.closest('[contenteditable]:not([contenteditable="false"])') !== null;
}

// Typing starts on the page itself (a text on a section), not in a dialog or sheet.
export function typesOnPage(target: EventTarget | null): boolean {
    return target instanceof Element && opensKeyboard(target) && !target.closest('[role="dialog"]');
}
