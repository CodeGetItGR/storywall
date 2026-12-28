import { act } from '@testing-library/react';
import type { Editor } from '@tiptap/core';

// Typing in a text that is open on the canvas, for tests: jsdom has no typing of its own for an editable element.
export const editorOf = (box: HTMLElement) => (box as HTMLElement & { editor: Editor }).editor;

export function typeInto(box: HTMLElement, words: string) {
    for (const letter of words) act(() => editorOf(box).view.dispatch(editorOf(box).state.tr.insertText(letter)));
}

export const emptyText = (box: HTMLElement) => act(() => void editorOf(box).commands.clearContent(true));
