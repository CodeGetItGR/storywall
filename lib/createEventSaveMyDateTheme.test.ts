import { describe, expect, it } from 'vitest';

import {
    isSaveMyDateThemeStepAvailable,
    pickedSaveMyDateTheme,
    planStarterEvent,
    usesSaveMyDateThemes,
} from '@/lib/createEventSaveMyDateTheme';
import { starterSectionTypes } from '@/lib/feedStarterSections';

const smdPlan = { moduleKeys: ['save_my_date', 'gallery'] };

describe('usesSaveMyDateThemes', () => {
    it('is on for the wizard, a plan with Save my date, and Save my date showing', () => {
        expect(usesSaveMyDateThemes({ isWizard: true, plan: smdPlan, showsSaveMyDate: true })).toBe(true);
    });
    it('is off for the old form, a plan without it, or Save my date hidden', () => {
        expect(usesSaveMyDateThemes({ isWizard: false, plan: smdPlan, showsSaveMyDate: true })).toBe(false);
        expect(usesSaveMyDateThemes({ isWizard: true, plan: { moduleKeys: ['theme'] }, showsSaveMyDate: true })).toBe(false);
        expect(usesSaveMyDateThemes({ isWizard: true, plan: smdPlan, showsSaveMyDate: false })).toBe(false);
        expect(usesSaveMyDateThemes({ isWizard: true, plan: null, showsSaveMyDate: true })).toBe(false);
    });
});

describe('isSaveMyDateThemeStepAvailable', () => {
    it('holds the step while the catalogue loads, then needs at least one theme', () => {
        expect(isSaveMyDateThemeStepAvailable({ uses: true, isLoading: true, count: 0 })).toBe(true);
        expect(isSaveMyDateThemeStepAvailable({ uses: true, isLoading: false, count: 2 })).toBe(true);
        expect(isSaveMyDateThemeStepAvailable({ uses: true, isLoading: false, count: 0 })).toBe(false);
        expect(isSaveMyDateThemeStepAvailable({ uses: false, isLoading: false, count: 2 })).toBe(false);
    });
});

describe('pickedSaveMyDateTheme', () => {
    const slugs = ['gamos-001', 'gamos-002'];
    it('keeps a pick that is still listed', () => expect(pickedSaveMyDateTheme('gamos-002', slugs)).toBe('gamos-002'));
    it('falls back to the first theme', () => {
        expect(pickedSaveMyDateTheme(null, slugs)).toBe('gamos-001');
        expect(pickedSaveMyDateTheme('withdrawn', slugs)).toBe('gamos-001');
    });
    it('is null with no themes', () => expect(pickedSaveMyDateTheme('gamos-001', [])).toBeNull());
});

describe('planStarterEvent', () => {
    const draft = { eventType: 'WEDDING', createdAt: '2026-12-19T10:00:00Z', id: 'e1' } as const;

    it('gives the draft the plan modules as available, so the starter sections are those of the paid event', () => {
        const starter = planStarterEvent(draft, ['save_my_date', 'wishlist']);
        expect(starterSectionTypes(starter)).toEqual(['invitation', 'date', 'countdown', 'locations', 'gallery', 'contact']);
    });

    it('differs from the same modules unavailable, which start nothing', () => {
        const starter = planStarterEvent(draft, ['save_my_date', 'wishlist']);
        const unpaid = { ...starter, modules: starter.modules.map((module) => ({ ...module, isAvailable: false })) };
        expect(starterSectionTypes(unpaid)).toEqual([]);
    });
});
