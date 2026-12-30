import { describe, expect, it } from 'vitest';

import { bringerOf, storedModules, withIncludedModules } from '@/lib/includedModules';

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

describe('storedModules', () => {
    it.each([
        ['adds what a new module brings', ['wishbook'], ['wishbook', 'posts'], ['wishbook', 'posts', 'gallery', 'schedule']],
        ['takes Schedule and RSVP off with the last module that brings them', ['save_my_date', 'schedule', 'rsvp'], ['schedule', 'rsvp'], []],
        ['keeps the gallery when Posts goes', ['posts', 'gallery', 'schedule'], ['gallery', 'schedule'], ['gallery']],
        ['keeps Schedule while the other one stays', ['posts', 'save_my_date'], ['save_my_date'], ['save_my_date', 'schedule', 'rsvp']],
        ['leaves a plan that had neither alone', ['schedule', 'wishbook'], ['schedule'], ['schedule']],
    ])('%s', (_name, before, requested, expected) => {
        expect(storedModules(before, requested)).toEqual(expected);
    });
});
