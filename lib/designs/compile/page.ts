import type { StyleReader } from '@/lib/designs/compile/declarations';
import { readInlineStyle } from '@/lib/designs/compile/styles';
import { type DesignSectionName, isDesignMark, isDesignSection, isDesignTag, markClass, SECTION_RULES } from '@/lib/designs/contract';
import type { DesignFile, DesignNode } from '@/lib/designs/format';

type PageReader = StyleReader & {
    design: DesignFile;
    // A picture's id by its place in the file.
    pictureIds: ReadonlyMap<string, string>;
};

const NAME = /^[a-zA-Z][\w-]{0,60}$/;
const HAS_LETTERS = /[\p{L}\p{N}]/u;

// Reads one section's elements into the pack's own tree. Whatever isn't on the lists is left out and reported.
function readSection(section: DesignSectionName, element: Element, reader: PageReader): DesignNode | null {
    const { problems, design, pictureIds } = reader;
    const rule = SECTION_RULES[section];
    const own = Object.keys(design.texts[section] ?? {});
    const placed = new Set<string>();
    const add: typeof problems.add = (code, detail) => problems.add(code, detail, section);

    const readPlace = (place: string, inItem: boolean) => {
        const known = inItem ? [...rule.must, ...rule.may] : own;
        if (place === 'heading' && !own.includes(place)) return add('headingWords', place);
        if (!known.includes(place)) return add('placeUnknown', place);
        placed.add(place);
    };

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
            } else if (name === 'style') node.style = readInlineStyle(value, reader);
            else if (name === 'src' && node.tag === 'img') {
                const id = pictureIds.get(value);
                if (id) node.picture = id;
                else add('pictureMissing', value);
            } else if (name.startsWith('data-') && isDesignMark(name.slice(5))) {
                const mark = name.slice(5) as keyof typeof marks;
                if (value && !NAME.test(value)) add('mark', `${name}="${value}"`);
                else {
                    marks[mark] = value;
                    classes.push(markClass(mark), ...(value ? [markClass(mark, value)] : []));
                }
            } else if (name.startsWith('data-')) add('mark', name);
            else add('attribute', `${name} (${node.tag})`);
        }
        const bad = classes.filter((one) => !/^dz[-_][\w-]{1,80}$/.test(one));
        bad.forEach((one) => add('attribute', one.slice(3)));
        if (classes.length) node.classes = classes.filter((one) => !bad.includes(one));
        if (Object.keys(marks).length) node.marks = marks;
        return marks;
    };

    const read = (source: Element, inItem: boolean): DesignNode | null => {
        const tag = source.tagName.toLowerCase();
        if (!isDesignTag(tag) || (tag === 'section' && source !== element)) {
            add('tag', tag);
            return null;
        }
        const node: DesignNode = { tag };
        const marks = readMarks(source, node);
        const insideItem = inItem || marks.item !== undefined;

        if (marks.text !== undefined) {
            readPlace(marks.text, insideItem);
            if (source.childNodes.length > 0 && HAS_LETTERS.test(source.textContent ?? '')) add('placeNotEmpty', marks.text);
            return node;
        }
        if (tag === 'img' && !node.picture && !source.hasAttribute('src')) add('pictureMissing', '<img>');
        if (marks.each !== undefined && marks.each !== rule.list) add('list', marks.each);
        if (marks['on-tap'] !== undefined && tag !== 'button') add('tapButton', tag);
        if (tag === 'button' && !marks.label && !source.querySelector('[data-text]')) add('buttonName', source.className || tag);
        if (marks.label && !design.labels[marks.label]) add('label', marks.label);

        const children: DesignNode[] = [];
        for (const child of [...source.childNodes]) {
            if (child.nodeType === 3) {
                if (HAS_LETTERS.test(child.textContent ?? '')) add('looseText', child.textContent?.trim().slice(0, 40));
            } else if (child.nodeType === 1) {
                if (marks.each !== undefined && !(child as Element).hasAttribute('data-item')) add('itemOnly', marks.each);
                const next = read(child as Element, insideItem);
                if (next) children.push(next);
            }
        }
        if (children.length) node.children = children;
        return node;
    };

    const node = read(element, false);
    if (!element.querySelector(`[data-each="${rule.list}"]`)) add('list', rule.list);
    for (const place of rule.must) if (!placed.has(place)) add('placeMissing', place);
    return node;
}

export function readPage(body: Element, reader: PageReader): Partial<Record<DesignSectionName, DesignNode>> {
    const sections: Partial<Record<DesignSectionName, DesignNode>> = {};
    for (const element of [...body.children]) {
        const name = element.getAttribute('data-section') ?? '';
        if (element.tagName !== 'SECTION') reader.problems.add('outsideSection', element.tagName.toLowerCase());
        else if (!isDesignSection(name)) reader.problems.add('sectionUnknown', name || '<section>');
        else if (sections[name]) reader.problems.add('sectionTwice', name);
        else {
            const node = readSection(name, element, reader);
            if (node) sections[name] = node;
        }
    }
    return sections;
}
