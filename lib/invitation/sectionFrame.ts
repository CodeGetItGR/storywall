// The block an editor draws for one section, on the page now, or null.
export function sectionFrame(id: string): HTMLElement | null {
    const frames = globalThis.document.querySelectorAll<HTMLElement>('[data-editor-section]');
    return [...frames].find((frame) => frame.dataset.editorSection === id) ?? null;
}
