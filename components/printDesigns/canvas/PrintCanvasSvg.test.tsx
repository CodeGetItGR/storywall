import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PrintCanvasSvg } from '@/components/printDesigns/canvas/PrintCanvasSvg';
import { printSize } from '@/lib/printDesigns/printSpecs';
import type { DrawOp } from '@/lib/printDesigns/render/drawList';

const OPS: DrawOp[] = [
    { kind: 'path', itemId: 'bg', m: [1, 0, 0, 1, 0, 0], d: 'M0 0L10 0L10 10Z', fill: '#112233', stroke: null, strokeWidth: 0, opacity: 1 },
    {
        kind: 'text',
        itemId: 't',
        m: [1, 0, 0, 1, 5, 5],
        font: 'noto-sans',
        weight: 'bold',
        emMm: 4,
        color: '#000000',
        lines: [{ text: 'Μαρία', x: 0, baseline: 3, width: 10 }],
    },
    {
        kind: 'image',
        itemId: 'p',
        m: [1, 0, 0, 1, 0, 0],
        clip: [{ op: 'M', x: 0, y: 0 }, { op: 'L', x: 5, y: 0 }, { op: 'L', x: 5, y: 5 }, { op: 'Z' }],
        photo: 'media:m1',
        box: { x: 0, y: 0, w: 5, h: 5 },
        orientation: 1,
    },
];

describe('PrintCanvasSvg', () => {
    it('draws every op inside a labelled svg in mm', () => {
        const { getByRole, container } = render(
            <PrintCanvasSvg ops={OPS} spec={printSize('poster-a3')} photoUrls={{ 'media:m1': '/a.jpg' }} label="Αφίσα" />,
        );
        const svg = getByRole('img', { name: 'Αφίσα' });
        expect(svg.getAttribute('viewBox')).toBe('-3 -3 303 426');
        expect(container.querySelector('path[fill="#112233"]')).not.toBeNull();
        expect(container.querySelector('text')?.textContent).toBe('Μαρία');
        expect(container.querySelector('text')?.getAttribute('font-family')).toBe('print-noto-sans-bold');
        expect(container.querySelector('image')?.getAttribute('href')).toBe('/a.jpg');
    });

    it('skips an image whose preview url is not known yet', () => {
        const { container } = render(<PrintCanvasSvg ops={OPS} spec={printSize('poster-a3')} photoUrls={{}} label="x" />);
        expect(container.querySelector('image')).toBeNull();
    });

    it('shows the guides only when asked', () => {
        const { container, rerender } = render(<PrintCanvasSvg ops={[]} spec={printSize('rollup-85x200')} photoUrls={{}} label="x" />);
        expect(container.querySelector('[data-guide]')).toBeNull();
        rerender(<PrintCanvasSvg ops={[]} spec={printSize('rollup-85x200')} photoUrls={{}} label="x" showGuides />);
        expect(container.querySelectorAll('[data-guide]').length).toBe(3);
    });
});
