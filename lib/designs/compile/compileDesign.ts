import type { StyleReader } from '@/lib/designs/compile/declarations';
import { readPage } from '@/lib/designs/compile/page';
import { type DesignProblem, problemList } from '@/lib/designs/compile/problems';
import { movementNames, readStyles, rootPictures } from '@/lib/designs/compile/styles';
import { DESIGN_FORMAT, designFileSchema, type DesignPack, designPackSchema } from '@/lib/designs/format';

export type DesignFiles = ReadonlyMap<string, Uint8Array<ArrayBuffer>>;
export type PictureSize = { width: number; height: number };

type CompileOptions = {
    // How big a picture is. The browser decodes it; a test says it.
    measure: (bytes: Uint8Array<ArrayBuffer>, path: string) => Promise<PictureSize>;
};

export type CompiledDesign = {
    // None while something is wrong.
    pack: DesignPack | null;
    problems: DesignProblem[];
    // Each picture's place in the file, by its id in the pack.
    files: Record<string, string>;
};

const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

// The same picture has the same id in every version of a design.
async function pictureId(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return `p-${[...hash.slice(0, 10)].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

function readJson(bytes: Uint8Array): unknown {
    try {
        return JSON.parse(decode(bytes));
    } catch {
        return null;
    }
}

// Turns a designer's files into a pack the page can draw. It reads them and never runs them: the page goes through
// DOMParser, which loads and executes nothing.
export async function compileDesign(files: DesignFiles, { measure }: CompileOptions): Promise<CompiledDesign> {
    const problems = problemList();
    const page = files.get('index.html');
    const json = files.get('design.json');
    if (!page) problems.add('fileMissing', 'index.html');
    if (!json) problems.add('fileMissing', 'design.json');
    if (!page || !json) return { pack: null, problems: problems.all, files: {} };

    const parsed = designFileSchema.safeParse(readJson(json));
    if (!parsed.success) {
        parsed.error.issues.forEach((issue) => problems.add('designFile', issue.path.join('.')));
        return { pack: null, problems: problems.all, files: {} };
    }
    const design = parsed.data;

    // Pictures
    const pictures: DesignPack['pictures'] = {};
    const pictureIds = new Map<string, string>();
    const numbers = new Map<string, number>();
    const paths = [...files.keys()].filter((path) => path.startsWith('img/')).sort();
    const measured = await Promise.all(
        paths.map(async (path) => {
            const bytes = files.get(path)!;
            const [id, size] = await Promise.all([pictureId(bytes), measure(bytes, path).catch(() => null)]);
            return { path, id, size };
        }),
    );
    for (const { path, id, size } of measured) {
        const alt = design.pictures[path];
        if (!alt) problems.add('pictureWords', path);
        if (!size || size.width > 4096 || size.height > 4096) problems.add('pictureSize', path);
        if (!alt || !size) continue;
        pictureIds.set(path, id);
        // Two copies of one picture share a number.
        pictures[id] ??= { number: Object.keys(pictures).length + 1, width: size.width, height: size.height, alt };
        numbers.set(path, pictures[id].number);
    }

    // Styles and elements
    const document = new DOMParser().parseFromString(decode(page), 'text/html');
    const styleElements = [...document.querySelectorAll('style')];
    const css = styleElements.map((element) => element.textContent ?? '').join('\n');
    styleElements.forEach((element) => element.remove());
    // design-kit.js is the designer's own checker: left out, like any script.
    document.querySelectorAll('script[src="design-kit.js"]').forEach((element) => element.remove());
    document
        .querySelectorAll('head script, head base, head meta[http-equiv]')
        .forEach((element) => problems.add('tag', element.tagName.toLowerCase()));
    const reader: StyleReader = { problems, pictures: numbers, movements: movementNames(css) };
    const { rules, movements } = readStyles(css, reader);
    const sections = readPage(document.body, { ...reader, design, pictureIds });
    const root = rootPictures(rules);
    for (const picture of Object.values(pictures)) if (root.has(picture.number)) picture.root = true;

    if (problems.all.length) return { pack: null, problems: problems.all, files: {} };
    const pack = designPackSchema.safeParse({
        format: DESIGN_FORMAT,
        name: design.name,
        fonts: design.fonts,
        colors: design.colors,
        texts: design.texts,
        labels: design.labels,
        pictures,
        sections,
        rules,
        movements,
    });
    if (!pack.success) {
        pack.error.issues.forEach((issue) => problems.add('tooBig', issue.path.join('.')));
        return { pack: null, problems: problems.all, files: {} };
    }
    return { pack: pack.data, problems: [], files: Object.fromEntries([...pictureIds].map(([path, id]) => [id, path])) };
}
