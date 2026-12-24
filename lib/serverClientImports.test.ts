import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

// On the server, everything exported by a 'use client' file is only a reference to it: a component can be
// rendered, but a constant, a key factory or a helper is unusable. A page that seeds the cache with such a key
// throws, its try/catch hides that, and the browser fetches the data again. Such values belong in lib/, where both
// the hook and the server page can read them.

const ROOT = process.cwd();
const ROUTE_FILE = /^(page|layout|template|not-found|loading|default|route)\.tsx?$/;
const SUFFIXES = ['', '.tsx', '.ts', '/index.tsx', '/index.ts'];

// `page <- client file: names`, one line each, for pages waiting to be fixed.
const KNOWN = [
    // Open PR 538 edits this page. Point these at lib/billingKeys, lib/eventTheme, lib/galleryArchive, lib/gift and
    // lib/giftAccount once it's in, and drop the re-exports the hooks keep for it.
    'app/(main)/(app)/(event)/events/[eventId]/manage/(root)/page.tsx <- hooks/useBilling.ts: billingKeys, extensionOptionsKeys, upgradeOptionsKeys',
    'app/(main)/(app)/(event)/events/[eventId]/manage/(root)/page.tsx <- hooks/useEventTheme.ts: eventThemeKeys',
    'app/(main)/(app)/(event)/events/[eventId]/manage/(root)/page.tsx <- hooks/useGalleryArchive.ts: galleryArchiveKeys',
    'app/(main)/(app)/(event)/events/[eventId]/manage/(root)/page.tsx <- hooks/useGift.ts: giftKeys',
    'app/(main)/(app)/(event)/events/[eventId]/manage/(root)/page.tsx <- hooks/useGiftAccount.ts: giftAccountKeys',
];

const sources = new Map<string, string>();
function sourceOf(file: string): string {
    if (!sources.has(file)) sources.set(file, readFileSync(file, 'utf8'));
    return sources.get(file) as string;
}

function isClientSource(source: string): boolean {
    return /^(?:\s|\/\/[^\n]*\n|\/\*[\s\S]*?\*\/)*['"]use client['"]/.test(source);
}

// The values a file imports or re-exports, by module, without types (erased), components (rendering them is fine) and
// hooks (they only run in the browser). A re-exported default is a page or layout component.
function importedValues(source: string): { specifier: string; names: string[] }[] {
    return [...source.matchAll(/^(?:import|export)\s+(?!type\b)([^'";=]*?)\s*from\s*['"]([^'"]+)['"]/gm)].map(([, clause, specifier]) => {
        const named = clause.match(/\{([\s\S]*)\}/)?.[1].split(',') ?? [];
        const whole = clause.replace(/\{[\s\S]*\}/, '').split(',');
        const names = [...named, ...whole]
            .map((name) => name.trim())
            .filter((name) => name && name !== 'default' && !name.startsWith('type '))
            .map((name) => name.split(/\s+as\s+/)[0]);
        return { specifier, names: names.filter((name) => !/^use[A-Z]/.test(name) && !/^[A-Z][A-Za-z0-9]*[a-z]/.test(name)) };
    });
}

function resolveImport(from: string, specifier: string): string | null {
    let base: string;
    if (specifier.startsWith('@/')) base = path.join(ROOT, specifier.slice(2));
    else if (specifier.startsWith('.')) base = path.join(path.dirname(from), specifier);
    else return null;
    return SUFFIXES.map((suffix) => base + suffix).find((file) => /\.tsx?$/.test(file) && existsSync(file) && statSync(file).isFile()) ?? null;
}

function routeFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) return routeFiles(file);
        return ROUTE_FILE.test(entry.name) ? [file] : [];
    });
}

const relative = (file: string) => path.relative(ROOT, file).replaceAll(path.sep, '/');

// Walks every server page, layout and route handler, and each file they load on the server.
function clientValuesOnServer(): { visited: number; found: string[] } {
    const visited = new Set<string>();
    const found: string[] = [];
    const queue = routeFiles(path.join(ROOT, 'app'));
    while (queue.length) {
        const file = queue.pop() as string;
        if (visited.has(file) || isClientSource(sourceOf(file))) continue;
        visited.add(file);
        for (const { specifier, names } of importedValues(sourceOf(file))) {
            const target = resolveImport(file, specifier);
            if (!target) continue;
            if (!isClientSource(sourceOf(target))) queue.push(target);
            else if (names.length) found.push(`${relative(file)} <- ${relative(target)}: ${names.sort().join(', ')}`);
        }
    }
    return { visited: visited.size, found: found.sort() };
}

// Reads hundreds of files: on a busy machine that takes longer than the default 5 seconds.
describe('server pages', () => {
    it("import only components from 'use client' files", () => {
        const { visited, found } = clientValuesOnServer();
        // Guards the walk itself: an empty graph would pass trivially.
        expect(visited).toBeGreaterThan(300);
        expect(found).toEqual(KNOWN);
    }, 30_000);
});

describe('importedValues', () => {
    it('keeps constants, key factories and helpers, not components, hooks or types', () => {
        const source = [
            `import Page, { giftKeys, PAGE_SIZE, type Gift, useGift, GiftCard, fetchGift as load } from '@/hooks/useGift';`,
            `import type { Other } from '@/lib/other';`,
            `import {\n    quizKeys,\n    QUIZ_MODULE,\n} from './quiz';`,
            `export { billingKeys } from '@/lib/billingKeys';`,
        ].join('\n');

        expect(importedValues(source)).toEqual([
            { specifier: '@/hooks/useGift', names: ['giftKeys', 'PAGE_SIZE', 'fetchGift'] },
            { specifier: './quiz', names: ['quizKeys', 'QUIZ_MODULE'] },
            { specifier: '@/lib/billingKeys', names: ['billingKeys'] },
        ]);
    });
});

describe('isClientSource', () => {
    it('reads the directive past comments only', () => {
        expect(isClientSource(`// A note\n'use client';\n`)).toBe(true);
        expect(isClientSource(`/* a */\n\n"use client"\n`)).toBe(true);
        expect(isClientSource(`import x from 'x';\n// 'use client'\n`)).toBe(false);
    });
});
