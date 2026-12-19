// Tells which captures a change can reach, from what each capture depended on (its footprint), never from a git diff.
// The design is in docs/superpowers/specs/2026-12-19-visual-affected-stories-design.md.
//
// A capture's footprint is:
//   - code: the compiled hash of every module its story file reaches (from visual-footprint.json, footprintPlugin.ts);
//   - copy: the values of the message keys it read (from its trace);
//   - CSS: every rule tied to classes, one of which was on its page (from its trace and the built stylesheets);
//   - files: the content of every non-hashed file it fetched from the build, and other hosts' URLs (from its trace).
// What every capture shares (the preview's code, CSS not tied to a class, Storybook's runtime files) is compared once:
// if it changed, every capture counts as affected.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import postcss, { type ChildNode, type Container } from 'postcss';

import { type BuildFootprint, type Catalog, CATALOG_MODULE, FOOTPRINT_FILE, FOOTPRINT_VERSION } from './footprintPlugin';
import type { StoryIndex } from './stories';
import type { AffectedSummary, CaptureRecord, CaptureTarget, CaptureTrace } from './types';

// The preview and copy.ts hand out the catalogs through messageTrace.ts, so the trace has every key they gave out.
const TRACED_CATALOG_IMPORTERS = new Set(['.storybook/preview.tsx', '.storybook/copy.ts']);
// The list of every story file. Adding a story changes it, but not what any other story looks like.
const STORY_LIST = 'virtual:/@storybook/builder-vite/storybook-stories.js';
const ENTRY = 'iframe.html';
// Storybook's own files in the build, which every story loads.
const RUNTIME_DIRS = ['sb-preview', 'sb-addons', 'sb-common-assets'];
const RUNTIME_FILES = ['vite-inject-mocker-entry.js', 'iframe.html'];
// Fetched files that are part of the runtime above, or whose content is already in the code: hashed build output
// and the story index (which only lists stories).
const SKIPPED_PATH = /^\/(assets\/|sb-|iframe\.html$|index\.json$|vite-inject-mocker-entry\.js$|api\/)/;
// Vite names built files name-hash.ext. The hash changes with the content, so stylesheets are matched by name.
const BUILD_HASH = /-[\w-]{8}(\.\w+)$/;

const sha = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 24);

type CssUnit = { file: string; classes: string[]; text: string };

export type Build = {
    footprint: BuildFootprint;
    storyFiles: Map<string, string>;
    units: CssUnit[];
    unitsByClass: Map<string, number[]>;
    shared: { code: string; css: string; runtime: string };
    dir: string;
    closures: Map<string, string | null>;
    files: Map<string, string>;
};

// --- CSS ---

function skipBalanced(text: string, start: number, open: string, close: string): number {
    let depth = 0;
    let quote = '';
    for (let index = start; index < text.length; index += 1) {
        const char = text[index];
        if (quote) {
            if (char === '\\') index += 1;
            else if (char === quote) quote = '';
        } else if (char === '"' || char === "'") quote = char;
        else if (char === '\\') index += 1;
        else if (char === open) depth += 1;
        else if (char === close) {
            depth -= 1;
            if (depth === 0) return index + 1;
        }
    }
    return text.length;
}

function unescapeIdentifier(name: string): string {
    return name.replace(/\\([0-9a-fA-F]{1,6})\s?|\\(.)/g, (_, hex: string | undefined, char: string | undefined) =>
        hex ? String.fromCodePoint(parseInt(hex, 16)) : (char ?? ''),
    );
}

// The classes a selector names, as the DOM spells them. Classes inside :not(...) don't have to be on the page for the
// selector to match, and attribute values can hold dots, so both are left out.
export function selectorClasses(selector: string): string[] {
    let bare = '';
    for (let index = 0; index < selector.length; ) {
        if (selector.startsWith(':not(', index)) {
            index = skipBalanced(selector, index + 4, '(', ')');
        } else if (selector[index] === '[') {
            index = skipBalanced(selector, index, '[', ']');
        } else if (selector[index] === '\\') {
            bare += selector.slice(index, index + 2);
            index += 2;
        } else {
            bare += selector[index];
            index += 1;
        }
    }
    const names = bare.match(/\.(-?(?:[_a-zA-Z\u0080-\uffff]|\\[0-9a-fA-F]{1,6}\s?|\\[^\n0-9a-fA-F])(?:[_a-zA-Z0-9\u0080-\uffff-]|\\[0-9a-fA-F]{1,6}\s?|\\[^\n0-9a-fA-F])*)/g);
    return [...new Set((names ?? []).map((name) => unescapeIdentifier(name.slice(1))))];
}

// Splits a stylesheet into rules tied to classes and everything else. A rule is tied to classes when every selector in
// its list names a class. Nested rules travel with their parent. At-rule wrappers (@media, @supports, @layer, @container)
// are kept in the rule's text.
export function splitStylesheet(css: string, file: string): { units: CssUnit[]; shared: string[] } {
    const units: CssUnit[] = [];
    const shared: string[] = [];
    const root = postcss.parse(css);
    root.walkComments((comment) => {
        comment.remove();
    });
    const wrappers = new Set(['media', 'supports', 'layer', 'container']);
    function visit(container: Container<ChildNode>, context: string) {
        for (const node of container.nodes ?? []) {
            if (node.type === 'atrule' && wrappers.has(node.name) && node.nodes) {
                visit(node, `${context}@${node.name} ${node.params}{`);
            } else if (node.type === 'rule') {
                const perSelector = node.selectors.map(selectorClasses);
                const text = `${context}${node.toString()}`;
                if (perSelector.every((classes) => classes.length > 0)) units.push({ file, classes: [...new Set(perSelector.flat())], text });
                else shared.push(text);
            } else {
                shared.push(`${context}${node.toString()}`);
            }
        }
    }
    visit(root, '');
    return { units, shared };
}

// --- Build data ---

function walkFiles(dir: string): string[] {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { recursive: true, encoding: 'utf8' })
        .map((name) => join(dir, name))
        .filter((path) => statSync(path).isFile())
        .sort();
}

const posix = (path: string) => path.split(sep).join('/');

function closureOf(footprint: BuildFootprint, starts: string[]): string | null {
    const seen = new Set<string>();
    const queue = [...starts];
    while (queue.length > 0) {
        const id = queue.pop() as string;
        if (seen.has(id)) continue;
        const entry = footprint.modules[id];
        if (!entry) return null;
        seen.add(id);
        for (const imported of entry.imports) {
            if (imported === STORY_LIST) continue;
            if (CATALOG_MODULE.test(imported) && TRACED_CATALOG_IMPORTERS.has(id)) continue;
            if (!seen.has(imported)) queue.push(imported);
        }
    }
    return sha(
        [...seen]
            .sort()
            .map((id) => `${id}:${footprint.modules[id].hash}`)
            .join('\n'),
    );
}

// Reads what the footprint needs from a built Storybook. Null when the build has no footprint (built before this
// existed, or without VISUAL_FOOTPRINT=1).
export function loadBuild(dir: string): Build | null {
    const file = join(dir, FOOTPRINT_FILE);
    if (!existsSync(file)) return null;
    const footprint = JSON.parse(readFileSync(file, 'utf8')) as BuildFootprint;
    if (footprint.v !== FOOTPRINT_VERSION) return null;
    const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as StoryIndex & {
        entries: Record<string, { importPath?: string }>;
    };
    const storyFiles = new Map<string, string>();
    for (const [id, entry] of Object.entries(index.entries)) {
        if (entry.importPath) storyFiles.set(id, entry.importPath.replace(/^\.\//, ''));
    }

    const units: CssUnit[] = [];
    const sharedCss: string[] = [];
    const stylesheets = walkFiles(join(dir, 'assets'))
        .filter((path) => path.endsWith('.css'))
        .map((path) => ({ path, name: posix(relative(dir, path)).replace(BUILD_HASH, '$1') }))
        .sort((a, b) => (a.name === b.name ? a.path.localeCompare(b.path) : a.name.localeCompare(b.name)));
    for (const { path, name } of stylesheets) {
        const split = splitStylesheet(readFileSync(path, 'utf8'), name);
        units.push(...split.units);
        sharedCss.push(`/* ${name} */`, ...split.shared);
    }
    const unitsByClass = new Map<string, number[]>();
    units.forEach((unit, position) => {
        for (const name of unit.classes) {
            const list = unitsByClass.get(name);
            if (list) list.push(position);
            else unitsByClass.set(name, [position]);
        }
    });

    const runtime = [...RUNTIME_DIRS.flatMap((name) => walkFiles(join(dir, name))), ...RUNTIME_FILES.map((name) => join(dir, name))]
        .filter((path) => existsSync(path))
        .map((path) => {
            const content = readFileSync(path, 'utf8').replace(/-[\w-]{8}\.(js|css)\b/g, '.$1');
            return `${posix(relative(dir, path))}:${sha(content)}`;
        })
        .join('\n');

    return {
        footprint,
        storyFiles,
        units,
        unitsByClass,
        shared: { code: closureOf(footprint, [ENTRY]) ?? 'missing', css: sha(sharedCss.join('\n')), runtime: sha(runtime) },
        dir,
        closures: new Map(),
        files: new Map(),
    };
}

// --- One capture ---

function storyClosure(build: Build, storyId: string): string | null {
    const file = build.storyFiles.get(storyId);
    if (!file) return null;
    if (!build.closures.has(file)) build.closures.set(file, closureOf(build.footprint, [file]));
    return build.closures.get(file) ?? null;
}

function cssPart(build: Build, classes: string[]): string {
    const positions = new Set<number>();
    for (const name of classes) for (const position of build.unitsByClass.get(name) ?? []) positions.add(position);
    return sha(
        [...positions]
            .sort((a, b) => a - b)
            .map((position) => `${build.units[position].file}\n${build.units[position].text}`)
            .join('\n'),
    );
}

function messageValue(catalogs: Record<string, Catalog>, path: string): unknown {
    const [catalog, ...keys] = path.split('.');
    const whole = keys[keys.length - 1] === '*';
    let node: unknown = catalogs[catalog];
    for (const key of whole ? keys.slice(0, -1) : keys) {
        node = node !== null && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined;
    }
    return node;
}

function copyPart(build: Build, messages: string[]): string {
    return sha(JSON.stringify(messages.map((path) => [path, messageValue(build.footprint.catalogs, path) ?? null])));
}

function fileHash(build: Build, path: string): string {
    const known = build.files.get(path);
    if (known) return known;
    const file = join(build.dir, ...decodeURIComponent(path).split('/'));
    const hash = existsSync(file) && statSync(file).isFile() ? sha(readFileSync(file).toString('base64')) : 'missing';
    build.files.set(path, hash);
    return hash;
}

function filesPart(build: Build, urls: string[]): string {
    const parts = urls.filter((url) => !SKIPPED_PATH.test(url)).map((url) => (url.startsWith('/') ? `${url}:${fileHash(build, url)}` : url));
    return sha(parts.join('\n'));
}

export type CapturePart = 'code' | 'copy' | 'css' | 'files';

// The parts of a capture's footprint in one build, given what the capture depended on. Null when the build doesn't
// know the story's file.
export function captureParts(build: Build, target: CaptureTarget, trace: CaptureTrace): Record<CapturePart, string> | null {
    const code = storyClosure(build, target.storyId);
    if (!code) return null;
    return { code, copy: copyPart(build, trace.messages), css: cssPart(build, trace.classes), files: filesPart(build, trace.urls) };
}

// --- Prediction ---

export type AffectedReason = CapturePart | 'new';

export type Prediction = {
    // Why every capture counts as affected, or null when the prediction went capture by capture.
    everything: string | null;
    // Affected head capture ids, with the first reason found for each.
    affected: Map<string, AffectedReason>;
};

const SHARED_REASONS: Record<keyof Build['shared'], string> = {
    code: 'The preview or Storybook setup code changed',
    css: 'CSS not tied to a class changed',
    runtime: "Storybook's own files changed",
};

// Which head captures a change can reach. A capture is unaffected when its footprint is the same in both builds,
// using the base capture's trace for both: if everything it depended on is the same, it renders the same page again.
export function predict(base: Build | null, head: Build | null, baseRecords: CaptureRecord[], headTargets: CaptureTarget[]): Prediction {
    const all = (everything: string): Prediction => ({ everything, affected: new Map(headTargets.map((target) => [target.id, 'new'])) });
    if (!base) return all('The base build has no footprint');
    if (!head) return all('This build has no footprint');
    for (const part of Object.keys(SHARED_REASONS) as (keyof Build['shared'])[]) {
        if (base.shared[part] !== head.shared[part]) return all(SHARED_REASONS[part]);
    }
    const baseById = new Map(baseRecords.map((record) => [record.id, record]));
    const affected = new Map<string, AffectedReason>();
    for (const target of headTargets) {
        const before = baseById.get(target.id);
        if (!before || before.status !== 'ok' || !before.trace) {
            affected.set(target.id, 'new');
            continue;
        }
        const baseParts = captureParts(base, target, before.trace);
        const headParts = captureParts(head, target, before.trace);
        if (!baseParts || !headParts) {
            affected.set(target.id, 'new');
            continue;
        }
        const changed = (['code', 'copy', 'css', 'files'] as CapturePart[]).find((part) => baseParts[part] !== headParts[part]);
        if (changed) affected.set(target.id, changed);
    }
    return { everything: null, affected };
}

// Hashed build files get new names whenever their content changes; the code and CSS parts already cover them.
const comparableTrace = (trace: CaptureTrace) => ({ ...trace, urls: trace.urls.filter((url) => !SKIPPED_PATH.test(url)) });
const sameTrace = (a: CaptureTrace, b: CaptureTrace) => JSON.stringify(comparableTrace(a)) === JSON.stringify(comparableTrace(b));

export type ShadowResult = AffectedSummary;

// Checks a prediction against what the full capture found. `reported` holds the ids the report lists as changed, new
// or removed. Removed captures aren't captured at all, so they never count as misses.
export function shadowResult(
    prediction: Prediction,
    headRecords: CaptureRecord[],
    baseRecords: CaptureRecord[],
    reported: { id: string; state: string }[],
): ShadowResult {
    const misses = reported
        .filter((entry) => entry.state === 'changed' || entry.state === 'new')
        .filter((entry) => !prediction.affected.has(entry.id))
        .map((entry) => entry.id)
        .sort();
    const baseById = new Map(baseRecords.map((record) => [record.id, record]));
    const traceDrift = headRecords
        .filter((record) => !prediction.affected.has(record.id) && record.trace)
        .filter((record) => {
            const before = baseById.get(record.id)?.trace;
            return before !== undefined && !sameTrace(before, record.trace as CaptureTrace);
        })
        .map((record) => record.id)
        .sort();
    const reasons: Partial<Record<AffectedReason, number>> = {};
    if (!prediction.everything) for (const reason of prediction.affected.values()) reasons[reason] = (reasons[reason] ?? 0) + 1;
    return { everything: prediction.everything, predicted: prediction.affected.size, total: headRecords.length, misses, traceDrift, reasons };
}

// Joins the shares' trial results into one. Every share compares the same two builds, so a reason to count everything
// is the same in each; the first one found is kept.
export function joinShadowResults(results: ShadowResult[]): ShadowResult | undefined {
    if (results.length === 0) return undefined;
    const reasons: ShadowResult['reasons'] = {};
    for (const result of results) {
        for (const [reason, count] of Object.entries(result.reasons) as [AffectedReason, number][]) reasons[reason] = (reasons[reason] ?? 0) + count;
    }
    return {
        everything: results.find((result) => result.everything)?.everything ?? null,
        predicted: results.reduce((sum, result) => sum + result.predicted, 0),
        total: results.reduce((sum, result) => sum + result.total, 0),
        misses: results.flatMap((result) => result.misses).sort(),
        traceDrift: results.flatMap((result) => result.traceDrift).sort(),
        reasons,
    };
}
