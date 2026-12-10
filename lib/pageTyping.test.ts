import { afterEach, describe, expect, it } from 'vitest';

import { typesOnPage } from '@/lib/pageTyping';

function add(html: string): HTMLElement {
    document.body.innerHTML = html;
    return document.querySelector('[data-target]') as HTMLElement;
}

afterEach(() => {
    document.body.innerHTML = '';
});

describe('typesOnPage', () => {
    it('takes a text being typed on the page', () => {
        expect(typesOnPage(add('<p contenteditable="true" data-target>Hi</p>'))).toBe(true);
        expect(typesOnPage(add('<div contenteditable="true"><span data-target>Hi</span></div>'))).toBe(true);
        expect(typesOnPage(add('<textarea data-target></textarea>'))).toBe(true);
        expect(typesOnPage(add('<input type="text" data-target />'))).toBe(true);
    });

    it('leaves out what opens no keyboard', () => {
        expect(typesOnPage(add('<input type="checkbox" data-target />'))).toBe(false);
        expect(typesOnPage(add('<button data-target>Go</button>'))).toBe(false);
        expect(typesOnPage(add('<p contenteditable="false" data-target>Hi</p>'))).toBe(false);
        expect(typesOnPage(null)).toBe(false);
    });

    it('leaves out typing in a dialog or sheet', () => {
        expect(typesOnPage(add('<div role="dialog"><input type="text" data-target /></div>'))).toBe(false);
    });
});
