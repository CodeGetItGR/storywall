// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { joinShadowResults, loadBuild, predict, selectorClasses, shadowResult, splitStylesheet } from './footprint';
import type { BuildFootprint, Catalog } from './footprintPlugin';
import type { CaptureRecord, CaptureTarget, CaptureTrace } from './types';

describe('selectorClasses', () => {
    it('names every class in a selector', () => {
        expect(selectorClasses('.a .b > .c')).toEqual(['a', 'b', 'c']);
    });

    it('undoes escapes, so names compare with the DOM', () => {
        expect(selectorClasses('.md\\:flex')).toEqual(['md:flex']);
        expect(selectorClasses('.w-1\\.5')).toEqual(['w-1.5']);
        expect(selectorClasses('.\\[\\&_p\\]\\:mt-2 p')).toEqual(['[&_p]:mt-2']);
        expect(selectorClasses('.\\31 0')).toEqual(['10']);
    });

    it('leaves out classes inside :not() and dots inside attribute values', () => {
        expect(selectorClasses('.a:not(.b, .c)')).toEqual(['a']);
        expect(selectorClasses('[data-name=".x"] .y')).toEqual(['y']);
    });

    it('finds none in an element selector', () => {
        expect(selectorClasses('h1 + p')).toEqual([]);
        expect(selectorClasses(':root')).toEqual([]);
    });
});

describe('splitStylesheet', () => {
    it('keeps rules tied to classes apart from the rest', () => {
        const { units, shared } = splitStylesheet(
            '.a{color:red}h1{margin:0}.b,p{color:blue}@media (min-width:768px){.md\\:flex{display:flex}}@font-face{font-family:X}@keyframes spin{to{rotate:1turn}}:root{--x:1px}',
            'assets/iframe.css',
        );
        expect(units.map((unit) => unit.classes)).toEqual([['a'], ['md:flex']]);
        expect(units[1].text).toBe('@media (min-width:768px){.md\\:flex{display:flex}');
        expect(shared).toEqual(['h1{margin:0}', '.b,p{color:blue}', '@font-face{font-family:X}', '@keyframes spin{to{rotate:1turn}}', ':root{--x:1px}']);
    });

    it('ignores comments', () => {
        expect(splitStylesheet('/* built at 12:00 */.a{color:red}', 'a.css').shared).toEqual([]);
    });
});

// --- Builds on disk ---

type BuildSpec = {
    modules: Record<string, { code: string; imports?: string[] }>;
    stories: Record<string, string>;
    css?: string;
    files?: Record<string, string>;
    catalogs?: Record<string, Catalog>;
    runtime?: string;
};

const dirs: string[] = [];

afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function write(path: string, content: string) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
}

const STORY_LIST = 'virtual:/@storybook/builder-vite/storybook-stories.js';

function makeBuild(spec: BuildSpec): string {
    const dir = mkdtempSync(join(tmpdir(), 'visual-footprint-'));
    dirs.push(dir);
    const storyFiles = [...new Set(Object.values(spec.stories))];
    const modules: BuildFootprint['modules'] = {
        'iframe.html': { hash: 'entry', imports: ['.storybook/preview.tsx', STORY_LIST] },
        [STORY_LIST]: { hash: `list-${storyFiles.join(',')}`, imports: storyFiles },
    };
    for (const [id, module] of Object.entries(spec.modules)) modules[id] = { hash: module.code, imports: module.imports ?? [] };
    const footprint: BuildFootprint = { v: 1, modules, catalogs: spec.catalogs ?? {} };
    write(join(dir, 'visual-footprint.json'), JSON.stringify(footprint));
    write(
        join(dir, 'index.json'),
        JSON.stringify({
            v: 5,
            entries: Object.fromEntries(
                Object.entries(spec.stories).map(([id, file]) => [id, { id, title: id, name: id, type: 'story', importPath: `./${file}` }]),
            ),
        }),
    );
    write(join(dir, 'assets', 'iframe-AbCd1234.css'), spec.css ?? '');
    write(join(dir, 'sb-preview', 'runtime.js'), spec.runtime ?? 'runtime');
    for (const [path, content] of Object.entries(spec.files ?? {})) write(join(dir, path), content);
    return dir;
}

const baseSpec = (): BuildSpec => ({
    modules: {
        '.storybook/preview.tsx': { code: 'preview', imports: ['messages/en.json'] },
        'messages/en.json': { code: 'catalog-1' },
        'components/A.stories.tsx': { code: 'a-story', imports: ['components/A.tsx'] },
        'components/A.tsx': { code: 'a', imports: ['components/Shared.tsx'] },
        'components/B.stories.tsx': { code: 'b-story', imports: ['components/B.tsx'] },
        'components/B.tsx': { code: 'b' },
        'components/Shared.tsx': { code: 'shared' },
    },
    stories: { 'a--one': 'components/A.stories.tsx', 'a--two': 'components/A.stories.tsx', 'b--one': 'components/B.stories.tsx' },
    css: '.a{color:red}.b{color:blue}body{margin:0}',
    files: { 'images/a.png': 'png-1', 'images/b.png': 'png-b' },
    catalogs: { en: { A: { title: 'A title', unused: 'x' }, B: { title: 'B title' } } },
});

const target = (storyId: string): CaptureTarget => ({ id: `${storyId}--en--mobile`, storyId, title: storyId, name: storyId, locale: 'en', width: 'mobile' });

const traces: Record<string, CaptureTrace> = {
    'a--one': { classes: ['a'], messages: ['en.A.title'], urls: ['/iframe.html', '/assets/x-AbCd1234.js', '/images/a.png'] },
    'a--two': { classes: ['a'], messages: [], urls: [] },
    'b--one': { classes: ['b'], messages: ['en.B.title'], urls: ['/images/b.png', 'https://fonts.gstatic.com/s/geist.woff2'] },
};

const records = (ids: string[]): CaptureRecord[] =>
    ids.map((id) => ({ ...target(id), status: 'ok', hash: 'h', error: null, trace: traces[id] }));

const ALL = ['a--one', 'a--two', 'b--one'];

function predictWith(change: (spec: BuildSpec) => void, baseRecords = records(ALL), both: (spec: BuildSpec) => void = () => undefined) {
    const baseBuild = baseSpec();
    both(baseBuild);
    const headSpec = baseSpec();
    both(headSpec);
    change(headSpec);
    return predict(loadBuild(makeBuild(baseBuild)), loadBuild(makeBuild(headSpec)), baseRecords, ALL.map(target));
}

describe('predict', () => {
    it('finds nothing affected when nothing changed', () => {
        expect(predictWith(() => undefined)).toEqual({ everything: null, affected: new Map() });
    });

    it('marks every capture of a story file whose code changed', () => {
        const { affected } = predictWith((spec) => {
            spec.modules['components/Shared.tsx'].code = 'shared-2';
        });
        expect([...affected]).toEqual([
            ['a--one--en--mobile', 'code'],
            ['a--two--en--mobile', 'code'],
        ]);
    });

    it('marks everything when the preview changed', () => {
        const prediction = predictWith((spec) => {
            spec.modules['.storybook/preview.tsx'].code = 'preview-2';
        });
        expect(prediction.everything).toBe('The preview or Storybook setup code changed');
        expect(prediction.affected.size).toBe(3);
    });

    it("marks everything when Storybook's own files changed", () => {
        expect(predictWith((spec) => (spec.runtime = 'runtime-2')).everything).toBe("Storybook's own files changed");
    });

    it('ignores a new story file, which changes only the story list', () => {
        const prediction = predictWith((spec) => {
            spec.modules['components/C.stories.tsx'] = { code: 'c' };
            spec.stories['c--one'] = 'components/C.stories.tsx';
        });
        expect(prediction).toEqual({ everything: null, affected: new Map() });
    });

    it('marks captures with a changed rule for a class on their page, and no others', () => {
        const { affected } = predictWith((spec) => {
            spec.css = '.a{color:green}.b{color:blue}body{margin:0}';
        });
        expect([...affected]).toEqual([
            ['a--one--en--mobile', 'css'],
            ['a--two--en--mobile', 'css'],
        ]);
    });

    it('ignores a new rule for a class no capture has', () => {
        expect(predictWith((spec) => (spec.css = `${spec.css}.c{color:pink}`)).affected.size).toBe(0);
    });

    it('marks everything when a rule not tied to a class changed', () => {
        expect(predictWith((spec) => (spec.css = '.a{color:red}.b{color:blue}body{margin:1px}')).everything).toBe('CSS not tied to a class changed');
    });

    it('marks a capture whose read message changed, through the traced preview', () => {
        const { affected } = predictWith((spec) => {
            spec.catalogs = { en: { A: { title: 'A new title', unused: 'x' }, B: { title: 'B title' } } };
            spec.modules['messages/en.json'].code = 'catalog-2';
        });
        expect([...affected]).toEqual([['a--one--en--mobile', 'copy']]);
    });

    it('ignores a message no capture read', () => {
        const prediction = predictWith((spec) => {
            spec.catalogs = { en: { A: { title: 'A title', unused: 'y' }, B: { title: 'B title' } } };
            spec.modules['messages/en.json'].code = 'catalog-2';
        });
        expect(prediction.affected.size).toBe(0);
    });

    it('counts every message for a story file that imports a catalog itself', () => {
        const { affected } = predictWith(
            (spec) => {
                spec.catalogs = { en: { A: { title: 'A title', unused: 'y' }, B: { title: 'B title' } } };
                spec.modules['messages/en.json'].code = 'catalog-2';
            },
            records(ALL),
            (spec) => {
                spec.modules['components/B.tsx'].imports = ['messages/en.json'];
            },
        );
        expect([...affected]).toEqual([['b--one--en--mobile', 'code']]);
    });

    it('marks a capture whose fetched file changed', () => {
        const { affected } = predictWith((spec) => {
            spec.files = { 'images/a.png': 'png-2', 'images/b.png': 'png-b' };
        });
        expect([...affected]).toEqual([['a--one--en--mobile', 'files']]);
    });

    it('marks a capture with no usable base record as new', () => {
        const baseRecords = records(ALL);
        baseRecords[1] = { ...baseRecords[1], trace: undefined };
        baseRecords[2] = { ...baseRecords[2], status: 'failed', hash: null };
        const { affected } = predictWith(() => undefined, baseRecords);
        expect([...affected]).toEqual([
            ['a--two--en--mobile', 'new'],
            ['b--one--en--mobile', 'new'],
        ]);
    });

    it('marks everything when a build has no footprint', () => {
        const empty = mkdtempSync(join(tmpdir(), 'visual-footprint-'));
        dirs.push(empty);
        const prediction = predict(loadBuild(empty), loadBuild(makeBuild(baseSpec())), records(ALL), ALL.map(target));
        expect(prediction.everything).toBe('The base build has no footprint');
        expect(prediction.affected.size).toBe(3);
    });
});

describe('shadowResult', () => {
    const prediction = { everything: null, affected: new Map([['a--one--en--mobile', 'code' as const]]) };

    it('lists changed captures outside the prediction as misses, and nothing else', () => {
        const result = shadowResult(prediction, records(ALL), records(ALL), [
            { id: 'a--one--en--mobile', state: 'changed' },
            { id: 'b--one--en--mobile', state: 'changed' },
            { id: 'gone--en--mobile', state: 'removed' },
            { id: 'a--two--en--mobile', state: 'failed' },
        ]);
        expect(result.misses).toEqual(['b--one--en--mobile']);
        expect(result.predicted).toBe(1);
        expect(result.total).toBe(3);
        expect(result.reasons).toEqual({ code: 1 });
    });

    it('lists predicted-unaffected captures whose trace changed', () => {
        const head = records(ALL);
        head[2] = { ...head[2], trace: { ...traces['b--one'], classes: ['b', 'c'] } };
        expect(shadowResult(prediction, head, records(ALL), []).traceDrift).toEqual(['b--one--en--mobile']);
    });

    it('ignores hashed build files getting new names', () => {
        const head = records(ALL).map((record) =>
            record.trace ? { ...record, trace: { ...record.trace, urls: record.trace.urls.map((url) => url.replace('AbCd1234', 'EfGh5678')) } } : record,
        );
        const nothingAffected = { everything: null, affected: new Map() };
        expect(shadowResult(nothingAffected, head, records(ALL), []).traceDrift).toEqual([]);
    });
});

describe('joinShadowResults', () => {
    it('adds up the shares and keeps the reason to count everything', () => {
        const share = (everything: string | null, misses: string[], reasons: Record<string, number>) => ({
            everything,
            predicted: 3,
            total: 10,
            misses,
            traceDrift: [],
            reasons,
        });
        expect(joinShadowResults([share(null, ['b'], { code: 2, css: 1 }), share('CSS not tied to a class changed', ['a'], { code: 1 })])).toEqual({
            everything: 'CSS not tied to a class changed',
            predicted: 6,
            total: 20,
            misses: ['a', 'b'],
            traceDrift: [],
            reasons: { code: 3, css: 1 },
        });
    });

    it('has nothing to join when no share ran the trial', () => {
        expect(joinShadowResults([])).toBeUndefined();
    });
});
