import { render } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { DesignRoot } from '@/components/designs/DesignRoot';
import { compileSmall } from '@/lib/designs/compile/testDesign';

it('gives a design its fonts, its colours and the pictures of its outer element', async () => {
    const { pack, files } = await compileSmall({ css: 'body { background: url(img/a.webp) }' });
    const urls = Object.fromEntries(Object.keys(files).map((id) => [id, '/a.webp']));
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            disconnect() {}
        },
    );
    render(
        <DesignRoot pack={pack!} urls={urls} lang="el" titleFont="Georgia" bodyFont="Verdana" still editing={false}>
            {null}
        </DesignRoot>,
    );
    const { style } = document.querySelector<HTMLElement>('.dz_root')!;
    const given = ['--title-font', '--body-font', ...['--dz-text', '--dz-primary', '--dz-secondary', '--dz-button-bg', '--dz-button-text'], '--p1'];
    expect(given.map((name) => style.getPropertyValue(name))).toEqual([
        'Georgia',
        'Verdana',
        '#111111',
        '#222222',
        '#333333',
        '#444444',
        '#ffffff',
        'url("/a.webp")',
    ]);
    // Where stars fly, in every design from the start.
    expect(document.querySelector('.dz_frame')!.lastElementChild!.className).toBe('dz_sky');
    // The page around it can be in another language, and then a screen reader would read this with that one's voice.
    expect(document.querySelector('.dz_root')!.closest('[lang]')?.getAttribute('lang')).toBe('el');
});
