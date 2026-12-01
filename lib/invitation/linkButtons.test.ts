import { produce } from 'immer';
import { describe, expect, it } from 'vitest';

import { saveLinkButton } from '@/lib/invitation/linkButtons';
import { SAMPLE_DOCUMENT } from '@/lib/invitation/samples';

const stays = SAMPLE_DOCUMENT.sections.find((section) => section.type === 'accommodation')!;
const places = SAMPLE_DOCUMENT.sections.find((section) => section.type === 'locations')!;

describe('saveLinkButton', () => {
    it("writes a stay's website or map link by the stay's id", () => {
        const stay = stays.type === 'accommodation' ? stays.data.items[0] : undefined;
        const next = produce(SAMPLE_DOCUMENT, saveLinkButton({ kind: 'stay', sectionId: stays.id, itemId: stay!.id, field: 'website' }, 'https://hotel.gr'));
        const saved = next.sections.find((section) => section.id === stays.id)!;
        expect(saved.type === 'accommodation' && saved.data.items[0].website).toBe('https://hotel.gr');
    });

    it("writes a place's map link", () => {
        const next = produce(SAMPLE_DOCUMENT, saveLinkButton({ kind: 'place', sectionId: places.id, field: 'receptionMap' }, 'https://maps.app.goo.gl/x'));
        const saved = next.sections.find((section) => section.id === places.id)!;
        expect(saved.type === 'locations' && saved.data.receptionMap).toBe('https://maps.app.goo.gl/x');
    });
});
