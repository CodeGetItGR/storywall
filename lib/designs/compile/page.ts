import type { StyleReader } from '@/lib/designs/compile/declarations';
import { checkSection, knownPlaces } from '@/lib/designs/compile/places';
import type { ProblemList } from '@/lib/designs/compile/problems';
import { readInlineStyle } from '@/lib/designs/compile/styles';
import { isOutOfPlace, readDrawingAttribute } from '@/lib/designs/compile/svg';
import {
    type DesignSectionName,
    isDesignMark,
    isDesignSection,
    isDesignTag,
    isDrawingTag,
    isOtherMark,
    markClass,
    REQUIRED_SECTIONS,
    SECTION_RULES,
} from '@/lib/designs/contract';
import { type DesignFile, type DesignNode, secondsSchema } from '@/lib/designs/format';

type PageReader = StyleReader & {
    design: DesignFile;
    // A picture's id by its place in the file.
    pictureIds: ReadonlyMap<string, string>;
};

const NAME = /^[a-zA-Z][\w-]{0,60}$/;
// What the app fills. An element is one of these at the most.
const PLACES = ['text', 'photo', 'app'] as const;
// A part of the app is a link, a button or a form. In a button one tap would count for both, and a browser takes a
// button out of a button. It ends a <p> where a form begins, and all of a part in a heading would be read as one.
const NO_PART = new Set(['button', 'p', 'h1', 'h2', 'h3', 'h4']);

// Where an element stands: somewhere in an item, straight inside a list or the game, inside a drawing, and in or as which
// of NO_PART.
type Where = { inItem: boolean; inList: boolean; inGame: boolean; inDrawing: boolean; noPart?: string };

// Reads one section's elements into the pack's own tree. Whatever isn't on the lists is left out and reported.
function readSection(section: DesignSectionName, element: Element, reader: PageReader): DesignNode | null {
    const { problems, design, pictureIds } = reader;
    const rule = SECTION_RULES[section];
    // Words of its own in "plain" would show in no language and nobody could change them.
    const texts = (!rule.isApps && design.texts[section]) || {};
    const places = knownPlaces(rule, Object.keys(texts), element.querySelector('[data-scroll]') !== null);
    const add: typeof problems.add = (code, detail) => problems.add(code, detail, section);
    const styleReader: StyleReader = { ...reader, problems: { all: problems.all, add } };

    const readMarks = (source: Element, node: DesignNode) => {
        const classes: string[] = [];
        const marks: NonNullable<DesignNode['marks']> = {};
        for (const { name, value } of [...source.attributes]) {
            if (name === 'class')
                classes.push(
                    ...value
                        .split(/\s+/)
                        .filter(Boolean)
                        .map((one) => `dz-${one}`),
                );
            else if (name === 'id') {
                if (NAME.test(value)) node.id = `dz-${value}`;
                else add('attribute', `id="${value}"`);
            } else if (name === 'style') node.style = readInlineStyle(value, styleReader);
            else if (name === 'src' && node.tag === 'img') {
                const id = pictureIds.get(value);
                if (id) node.picture = id;
                else add(value && !value.startsWith('img/') ? 'address' : 'pictureMissing', value);
            } else if (name.startsWith('data-') && isDesignMark(name.slice(5))) {
                const mark = name.slice(5) as keyof typeof marks;
                const isKnown =
                    mark === 'seconds' ? secondsSchema.safeParse(value).success : !value || (NAME.test(value) && !isOtherMark(mark, value));
                if (!isKnown) add('mark', `${name}="${value}"`);
                else {
                    marks[mark] = value;
                    classes.push(markClass(mark), ...(value ? [markClass(mark, value)] : []));
                }
            } else if (name.startsWith('data-')) add('mark', name);
            else if (isDrawingTag(node.tag)) readDrawingAttribute(node, name, value, add);
            else add('attribute', `${name} (${node.tag})`);
        }
        const bad = classes.filter((one) => !/^dz[-_][\w-]{1,80}$/.test(one));
        bad.forEach((one) => add('attribute', one.slice(3)));
        if (classes.length) node.classes = classes.filter((one) => !bad.includes(one));
        if (Object.keys(marks).length) node.marks = marks;
        return marks;
    };

    // Whether each mark can stand on this element, and here.
    const checkMarks = ({ tag, marks = {} }: DesignNode, { inItem, inList, inGame, noPart }: Where) => {
        const isDrawing = isDrawingTag(tag);
        // Nothing can stand in a picture or a line break, and in a drawing only its shapes. A section also takes what the
        // host adds to it.
        if (tag === 'img' || tag === 'br' || tag === 'section' || isDrawing)
            for (const mark of [...PLACES, 'each', 'game'] as const)
                if (marks[mark] !== undefined) add(isDrawing ? 'drawing' : 'attribute', `data-${mark} (${tag})`);
        // In an item, everybody would be drawn again for everybody.
        if (marks.each !== undefined && (marks.each !== rule.list?.name || inItem)) add('list', marks.each || 'data-each');
        if (marks.item !== undefined && !inList && !inGame) add('mark', 'data-item');
        // The looks of a game take turns, and none is for a kind of its own.
        if (inGame && marks.item) add('mark', `data-item="${marks.item}"`);
        if (marks.game !== undefined && (section !== 'game' || marks.game !== 'tap'))
            add('mark', section === 'game' ? `data-game="${marks.game}"` : 'data-game');
        if (marks.seconds !== undefined && marks.game === undefined) add('mark', 'data-seconds');
        const isTapped = marks['on-tap'] !== undefined || marks.box !== undefined || (inGame && marks.item !== undefined);
        if (isTapped && tag !== 'button') add('tapButton', tag);
        if (marks.app !== undefined && noPart) add('mark', `data-app="${marks.app}" (${noPart})`);
        const { burst } = marks;
        if (burst !== undefined && burst !== 'stars' && !(burst === 'dust' && tag === 'section')) add('mark', `data-burst="${burst}"`);
        if (marks.label && !Object.hasOwn(design.labels, marks.label)) add('label', marks.label);
        if (tag === 'svg' && !marks.label && marks.decor === undefined) add('label', '<svg>');
        for (const mark of ['letters', 'fit'] as const) if (marks[mark] !== undefined && marks.text === undefined) add('mark', `data-${mark}`);
        for (const mark of ['if', 'unless'] as const) {
            const asked = marks[mark];
            if (asked !== undefined && !places.canAsk(asked, inItem)) add('placeUnknown', asked || `data-${mark}`);
        }
    };

    const read = (source: Element, where: Where): DesignNode | null => {
        const tag = source.tagName.toLowerCase();
        if (isOutOfPlace(tag, where.inDrawing)) {
            add('drawing', tag);
            return null;
        }
        if (!isDesignTag(tag) || (tag === 'section' && source !== element)) {
            add('tag', tag);
            return null;
        }
        const node: DesignNode = { tag };
        const marks = readMarks(source, node);
        const inItem = where.inItem || marks.item !== undefined;
        const noPart = NO_PART.has(tag) ? tag : where.noPart;
        checkMarks(node, { ...where, inItem, noPart });

        const hasText = marks.text !== undefined || source.querySelector('[data-text]') !== null;
        if (tag === 'button' && !marks.label && !hasText) add('buttonName', source.className || tag);

        const [kind, ...others] = PLACES.filter((one) => marks[one] !== undefined);
        if (kind) {
            const place = marks[kind] ?? '';
            // A heading is a text of the design's own that every section may have, so only its words can be missing.
            const isHeading = kind === 'text' && place === 'heading' && !inItem && !rule.isApps;
            if (!places.has(kind, place, inItem)) add(isHeading ? 'headingWords' : 'placeUnknown', place || `data-${kind}`);
            others.forEach((other) => add('mark', `data-${other}`));
            if (source.children.length > 0 || source.textContent?.trim()) add('placeNotEmpty', place || `data-${kind}`);
            return node;
        }
        if (tag === 'img' && !node.picture && !source.hasAttribute('src')) add('pictureMissing', '<img>');

        const inside: Where = { inItem, inList: marks.each !== undefined, inGame: marks.game !== undefined, inDrawing: isDrawingTag(tag), noPart };
        const children: DesignNode[] = [];
        let space = false;
        for (const child of [...source.childNodes]) {
            if (child.nodeType === 3) {
                const loose = child.textContent?.trim();
                if (loose) add('looseText', loose.slice(0, 40));
                // Between two shapes it shows nothing.
                space = children.length > 0 && !inside.inDrawing;
            } else if (child.nodeType === 1) {
                if ((inside.inList || inside.inGame) && !(child as Element).hasAttribute('data-item')) add('itemOnly', marks.each ?? 'data-game');
                const next = read(child as Element, inside);
                if (next) children.push(space ? { ...next, space } : next);
                space = false;
            }
        }
        if (children.length) node.children = children;
        return node;
    };

    const node = read(element, { inItem: false, inList: false, inGame: false, inDrawing: false });
    checkSection(element, rule, texts, add);
    return node;
}

export function checkRequired(body: Element, problems: ProblemList) {
    const names = new Set([...body.children].map((element) => element.getAttribute('data-section')));
    for (const name of REQUIRED_SECTIONS) if (!names.has(name)) problems.add('sectionMissing', name);
}

export function readPage(body: Element, reader: PageReader): Partial<Record<DesignSectionName, DesignNode>> {
    const sections: Partial<Record<DesignSectionName, DesignNode>> = {};
    for (const { nodeType, textContent } of [...body.childNodes])
        if (nodeType === 3 && textContent?.trim()) reader.problems.add('looseText', textContent.trim().slice(0, 40));
    for (const element of [...body.children]) {
        const name = element.getAttribute('data-section') ?? '';
        const tag = element.tagName.toLowerCase();
        // A script stands at the end of the page, and is no better inside a section.
        if (tag !== 'section') reader.problems.add(isDesignTag(tag) ? 'outsideSection' : 'tag', tag);
        else if (!isDesignSection(name)) reader.problems.add('sectionUnknown', name || '<section>');
        else if (sections[name]) reader.problems.add('sectionTwice', name);
        else {
            const node = readSection(name, element, reader);
            if (node) sections[name] = node;
        }
    }
    return sections;
}
