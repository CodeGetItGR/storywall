import { describe, expect, it } from 'vitest';

import { FEED_BANDS_CLASS, FEED_EDIT_ROOT_CLASS, feedColumnClass } from '@/lib/feedColumn';

describe('feedColumnClass', () => {
    it('keeps the page in one column', () => {
        expect(feedColumnClass(false).split(' ')).toContain('lg:max-w-2xl');
    });

    it('widens an older invitation only while it is drawn on its theme', () => {
        const classes = feedColumnClass(false).split(' ');
        expect(classes).toContain(`lg:has-[>.${FEED_BANDS_CLASS},>.${FEED_EDIT_ROOT_CLASS}>.${FEED_BANDS_CLASS}]:max-w-none`);
        expect(classes.filter((name) => name.startsWith('lg:') && name !== 'lg:max-w-2xl').every((name) => name.startsWith('lg:has-['))).toBe(true);
    });

    // Edit mode's text editing wraps the sections in a box without a layout of its own (InlineTextEditing).
    it('widens an older invitation in edit mode too', () => {
        const selector = /^lg:has-\[(.+?)\]:max-w-none$/;
        const widens = feedColumnClass(false).split(' ').map((name) => selector.exec(name)?.[1]).find(Boolean);
        const page = document.createElement('div');
        page.innerHTML = `<div class="${FEED_EDIT_ROOT_CLASS}"><div class="${FEED_BANDS_CLASS}"></div></div>`;
        expect(page.matches(`:has(${widens})`)).toBe(true);
        page.innerHTML = `<div class="${FEED_EDIT_ROOT_CLASS}"><div></div></div>`;
        expect(page.matches(`:has(${widens})`)).toBe(false);
    });

    it('lets only the invitation out of the column when wide', () => {
        const classes = feedColumnClass(true).split(' ');
        expect(classes).not.toContain('lg:max-w-2xl');
        expect(classes.filter((name) => name.includes(`:not(.${FEED_BANDS_CLASS}`))).toHaveLength(3);
    });
});
