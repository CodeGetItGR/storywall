import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { compileDesign, type DesignFiles } from '@/lib/designs/compile/compileDesign';

// For tests: the circus's troupe from public/design-proof, and small designs made of a page and its styles.

const FOLDER = join(process.cwd(), 'public/design-proof');
const bytes = (text: string) => new TextEncoder().encode(text) as Uint8Array<ArrayBuffer>;
const file = (path: string) => new Uint8Array(readFileSync(join(FOLDER, path)));

export const measure = async () => ({ width: 100, height: 200 });

export function circusFiles(): Map<string, Uint8Array<ArrayBuffer>> {
    const pictures = readdirSync(join(FOLDER, 'img')).map((name) => `img/${name}`);
    return new Map(['index.html', 'design.json', ...pictures].map((path) => [path, file(path)]));
}

export const PLAIN_SECTION =
    '<section data-section="godparents"><h2 data-text="heading"></h2><div data-each="people"><p data-item><b data-text="name"></b></p></div></section>';

const words = { el: 'Λέξη', en: 'Word' };

export function smallDesign({
    css = '',
    body = PLAIN_SECTION,
    head = '',
    json = {},
}: { css?: string; body?: string; head?: string; json?: object } = {}): DesignFiles {
    const design = {
        format: 1,
        name: 'Small',
        fonts: { title: 'Playpen Sans', body: 'Playpen Sans' },
        colors: { text: '#111111', primary: '#222222', secondary: '#333333', buttonBg: '#444444', buttonText: '#ffffff', page: '#eeeeee' },
        texts: { parents: { heading: words, hint: words }, godparents: { heading: words } },
        labels: { tiger: words },
        pictures: { 'img/a.webp': words },
        ...json,
    };
    return new Map([
        ['index.html', bytes(`<!doctype html><html><head>${head}<style>${css}</style></head><body>${body}</body></html>`)],
        ['design.json', bytes(JSON.stringify(design))],
        ['img/a.webp', bytes('a picture')],
    ]);
}

export const compileSmall = (design: Parameters<typeof smallDesign>[0]) => compileDesign(smallDesign(design), { measure });
