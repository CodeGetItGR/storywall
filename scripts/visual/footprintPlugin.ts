// A Vite plugin for the Storybook build that writes visual-footprint.json into the build: every module the build
// compiled, with a hash of its compiled code and the modules it imports, and the message catalogs. The visual check
// uses it to tell which captures a change can reach (see footprint.ts).
//
// It only runs when VISUAL_FOOTPRINT=1, which the visual check's build sets.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { relative, sep } from 'node:path';

import type { Plugin } from 'vite';

export const FOOTPRINT_FILE = 'visual-footprint.json';
export const FOOTPRINT_VERSION = 1;

export type FootprintModule = { hash: string; imports: string[] };
export type Catalog = { [key: string]: string | Catalog };
export type BuildFootprint = { v: number; modules: Record<string, FootprintModule>; catalogs: Record<string, Catalog> };

// The app's message catalogs: messages/en.json is the catalog "en".
export const CATALOG_MODULE = /^messages\/([\w-]+)\.json$/;

const sha = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);

function splitQuery(id: string): [string, string] {
    const at = id.indexOf('?');
    return at < 0 ? [id, ''] : [id.slice(0, at), id.slice(at + 1)];
}

// Module ids are absolute paths, and the base is built in another folder, so ids are kept relative to the project.
// A package is named from its node_modules folder on, wherever that folder is. Virtual modules keep their name.
export function normalizeId(id: string, root: string): string {
    const bare = id.startsWith('\0') ? id.slice(1) : id;
    const [path, query] = splitQuery(bare.split(sep).join('/'));
    const packageAt = path.lastIndexOf('/node_modules/');
    let name = path;
    if (packageAt >= 0) name = path.slice(packageAt + 1);
    else if (/^([a-zA-Z]:)?\//.test(path)) {
        const inside = relative(root, path).split(sep).join('/');
        name = inside.startsWith('..') ? path : inside;
    }
    return query ? `${name}?${query}` : name;
}

// Some virtual modules spell out the project's absolute path, which differs between the head and base builds.
export function withoutRoot(code: string, root: string): string {
    const forward = root.split(sep).join('/');
    return code.split(root).join('<root>').split(forward).join('<root>');
}

// Storybook's builder also names the imports in its virtual modules after a hash of each file's absolute path
// (entry_preview_336182573), so those numbers are left out too.
export function comparableCode(name: string, code: string, root: string): string {
    const relative = withoutRoot(code, root);
    return name.startsWith('virtual:/@storybook/builder-vite/') ? relative.replace(/\b(\w+?)_\d{6,}\b/g, '$1_N') : relative;
}

export function footprintPlugin(root: string): Plugin {
    return {
        name: 'visual-footprint',
        apply: 'build',
        generateBundle() {
            const modules: Record<string, FootprintModule> = {};
            const catalogs: Record<string, Catalog> = {};
            for (const id of this.getModuleIds()) {
                const info = this.getModuleInfo(id);
                if (!info) continue;
                const name = normalizeId(id, root);
                const code = info.isExternal ? `external:${name}` : comparableCode(name, info.code ?? '', root);
                const imports = [...info.importedIds, ...info.dynamicallyImportedIds].map((imported) => normalizeId(imported, root));
                modules[name] = { hash: sha(code), imports: [...new Set(imports)].sort() };
                const catalog = CATALOG_MODULE.exec(name);
                if (catalog) catalogs[catalog[1]] = JSON.parse(readFileSync(id, 'utf8')) as Catalog;
            }
            const footprint: BuildFootprint = { v: FOOTPRINT_VERSION, modules, catalogs };
            this.emitFile({ type: 'asset', fileName: FOOTPRINT_FILE, source: JSON.stringify(footprint) });
        },
    };
}
