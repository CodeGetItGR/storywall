import { readFileSync } from 'node:fs';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';

import { PartFrame } from '@/components/designs/parts/PartFrame';

const addSheet = (path: string) => (document.head.appendChild(document.createElement('style')).textContent = readFileSync(path, 'utf8'));
const frameOf = (inside: string) => getComputedStyle(screen.getByText(inside).parentElement!);

beforeEach(() => {
    render(
        <div className="dz_root" style={{ textAlign: 'center' }}>
            <PartFrame>
                <p>IBAN</p>
                <a href="#reply" className="dz_button">
                    RSVP
                </a>
            </PartFrame>
        </div>,
    );
});
afterEach(() => {
    cleanup();
    document.head.replaceChildren();
});

// Whichever of the two comes last on the page.
it.each([
    ['design.css', 'last', ['components/saveMyDate/invitation/invitation.css', 'components/designs/design.css']],
    ['design.css', 'first', ['components/designs/design.css', 'components/saveMyDate/invitation/invitation.css']],
])('gives a part the invitation’s styles in the design’s colours, with %s %s', (_, __, sheets) => {
    sheets.forEach(addSheet);
    const frame = frameOf('IBAN');
    // Its own white page would hide what the design painted under it.
    expect([frame.backgroundColor, frame.textAlign]).toEqual(['rgba(0, 0, 0, 0)', 'center']);
    expect(frame.getPropertyValue('--radius')).toBe('24px');
    expect(['--site-text', '--site-muted', '--primary', '--btn-bg', '--btn-text'].map((name) => frame.getPropertyValue(name))).toEqual([
        'var(--dz-text)',
        'var(--dz-text)',
        'var(--dz-primary)',
        'var(--dz-button-bg)',
        'var(--dz-button-text)',
    ]);
});

// Also among the invitation's own styles, which have one for every link.
it.each([[['invitation.css', 'design.css']], [['design.css', 'invitation.css']]])('gives a button its size and the design’s colours: %s', (order) => {
    order.forEach((name) => addSheet(name === 'design.css' ? `components/designs/${name}` : `components/saveMyDate/invitation/${name}`));
    const button = getComputedStyle(screen.getByText('RSVP'));
    expect(['min-height', 'background', 'color'].map((name) => button.getPropertyValue(name))).toEqual([
        '48px',
        'var(--dz-button-bg)',
        'var(--dz-button-text)',
    ]);
});

it('lets a design’s styles reach what is in it', () => {
    expect(screen.getByText('IBAN').matches(':where(.dz_part *)')).toBe(true);
});
