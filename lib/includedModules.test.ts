import { describe, expect, it } from 'vitest';

import { bringerOf, withIncludedModules } from '@/lib/includedModules';

describe('withIncludedModules', () => {
    it.each([
        ['the invitation', ['save_my_date'], ['save_my_date', 'schedule', 'rsvp']],
        ['Posts', ['posts'], ['posts', 'gallery', 'schedule']],
        ['both', ['save_my_date', 'posts'], ['save_my_date', 'posts', 'schedule', 'rsvp', 'gallery']],
        ['any other module', ['gallery', 'wishbook'], ['gallery', 'wishbook']],
        ['nothing', [], []],
    ])('adds what %s brings, after the keys themselves', (_name, keys, expected) => {
        expect(withIncludedModules(keys)).toEqual(expected);
    });

    it('keeps the order of a module that was there already', () => {
        expect(withIncludedModules(['rsvp', 'save_my_date'])).toEqual(['rsvp', 'save_my_date', 'schedule']);
    });
});

describe('bringerOf', () => {
    it('names the module on the plan that brings it', () => {
        expect(bringerOf('gallery', ['posts', 'gallery'])).toBe('posts');
        expect(bringerOf('rsvp', ['save_my_date', 'rsvp'])).toBe('save_my_date');
    });

    it('names Posts when both bring the schedule', () => {
        expect(bringerOf('schedule', ['save_my_date', 'posts', 'schedule'])).toBe('posts');
        expect(bringerOf('schedule', ['save_my_date', 'schedule'])).toBe('save_my_date');
    });

    it('is null for a module nothing on the plan brings', () => {
        expect(bringerOf('schedule', ['schedule', 'gallery'])).toBeNull();
        expect(bringerOf('posts', ['posts', 'save_my_date'])).toBeNull();
    });
});
