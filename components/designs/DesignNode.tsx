import { type CSSProperties, Fragment, type RefCallback } from 'react';

import { useTypedText } from '@/hooks/useTypedText';
import { isDrawingTag } from '@/lib/designs/contract';
import type { DesignNode as Node, DesignPack } from '@/lib/designs/format';
import { inlineStyle, styleOver } from '@/lib/designs/styles';
import { hostTextStyle } from '@/lib/designs/textStyle';
import type { DesignedSection, DesignItem, DesignValues } from '@/lib/designs/values';
import type { RenderContext } from '@/lib/invitation/render';
import { type InvitationTextProps, readTextField } from '@/lib/invitation/textEditing';
import { cn } from '@/lib/utils';

export type DesignScene = {
    pack: DesignPack;
    // Each picture's address, by its id in the pack.
    urls: Readonly<Record<string, string>>;
    section: DesignedSection;
    values: DesignValues;
    lang: 'el' | 'en';
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
};

type DesignNodeProps = {
    node: Node;
    scene: DesignScene;
    // The item it is drawn for, inside a list.
    item?: DesignItem;
    // What the app adds to this element: an item's number, a section's name.
    extra?: { ref?: RefCallback<HTMLElement>; style?: CSSProperties; attributes?: Record<string, string> };
};

// The marks a movement or a style reads while the page runs. The rest are only for the compiler and the classes.
const LIVE_MARKS = ['on-tap', 'on-seen', 'appear', 'burst'] as const;

// What the event's texts say in an element and everything in it that is read aloud.
function textsIn({ marks, children = [] }: Node, texts: DesignValues['texts']): string[] {
    if (marks?.decor !== undefined) return [];
    const own = marks?.text && Object.hasOwn(texts, marks.text) ? texts[marks.text].shown.trim() : '';
    return [own, ...children.flatMap((child) => textsIn(child, texts))].filter(Boolean);
}

function attributesOf(node: Node, scene: DesignScene, texts: DesignValues['texts']): Record<string, string | undefined> {
    const attributes: Record<string, string | undefined> = { id: node.id };
    for (const mark of LIVE_MARKS) if (node.marks?.[mark] !== undefined) attributes[`data-${mark}`] = node.marks[mark];
    const label = node.marks?.label;
    if (label && Object.hasOwn(scene.pack.labels, label)) attributes['aria-label'] = scene.pack.labels[label][scene.lang];
    if (node.marks?.decor !== undefined) attributes['aria-hidden'] = 'true';
    if (node.tag === 'button') {
        attributes.type = 'button';
        // A button's label is all that is read of it, so a name in it is said there too.
        if (attributes['aria-label']) attributes['aria-label'] = [attributes['aria-label'], ...textsIn(node, texts)].join(', ');
    }
    return attributes;
}

type HostTextProps = Pick<DesignScene, 'section' | 'ctx'> &
    Pick<InvitationTextProps, 'tag' | 'id' | 'className' | 'style'> & { path: string; shown: string };

// A text of the event while the host edits it: the editor's own typing, on the design's element.
function HostText({ section, ctx, path, shown, ...look }: HostTextProps) {
    const target = { kind: 'field' as const, sectionId: section.id, path };
    const value = useTypedText(target, readTextField(section, path) ?? shown, shown);
    return ctx.renderText?.({ target, value, hint: ctx.hint?.(section, path), ...look });
}

// One element of a design, and everything in it.
export function DesignNode({ node, scene, item, extra }: DesignNodeProps) {
    const { pack, urls, values, section, ctx, lang } = scene;
    const Tag = node.tag;
    // Drawings are read into the pack already, and not drawn yet.
    if (isDrawingTag(Tag)) return null;
    const className = cn('dz', node.classes);
    const style = { ...inlineStyle(node.style, pack.id), ...extra?.style };
    const texts = item ? item.texts : values.texts;
    const attributes = { ...attributesOf(node, scene, texts), ...extra?.attributes };

    // A text of the event, typed in place while the host edits
    const place = node.marks?.text;
    if (place) {
        // Every object has a "constructor" of its own.
        const text = Object.hasOwn(texts, place) ? texts[place] : undefined;
        if (!text) return null;
        const chosen = text.path ? hostTextStyle(section.textStyles[text.path]) : {};
        const own = styleOver(style, chosen);
        const isPlaced = 'textAlign' in chosen || 'marginTop' in chosen || 'marginBottom' in chosen;
        const classes = cn(className, isPlaced && 'dz_placed');
        if (ctx.renderText && text.path)
            return (
                <HostText section={section} ctx={ctx} path={text.path} shown={text.shown} tag={Tag} id={node.id} className={classes} style={own} />
            );
        if (!text.shown.trim()) return null;
        return (
            <Tag className={classes} style={own} {...attributes}>
                {text.shown}
            </Tag>
        );
    }

    // A picture
    if (node.tag === 'img') {
        const picture = node.picture ? pack.pictures[node.picture] : undefined;
        if (!node.picture || !picture) return null;
        return (
            // eslint-disable-next-line @next/next/no-img-element -- drawn at the size the design gives it, from files already small
            <img
                src={urls[node.picture]}
                alt={picture.alt[lang]}
                width={picture.width}
                height={picture.height}
                loading="lazy"
                decoding="async"
                draggable={false}
                className={className}
                style={style}
                {...attributes}
            />
        );
    }
    if (node.tag === 'br') return <br className={className} style={style} {...attributes} />;

    // A list: its looks take turns, with a space between two items as between any two elements of a page
    if (node.marks?.each !== undefined) {
        const looks = node.children ?? [];
        // Never a list inside a list: everybody would be drawn again for everybody.
        if (item || !looks.length || !values.items.length) return null;
        return (
            <Tag ref={extra?.ref} className={className} style={{ ...style, '--count': values.items.length } as CSSProperties} {...attributes}>
                {values.items.map((one, index) => (
                    // Another look is drawn from the start: changed in place, it could stay unseen or lose what the host chose.
                    <Fragment key={`${one.id} ${index % looks.length}`}>
                        {index > 0 && ' '}
                        <DesignNode
                            node={looks[index % looks.length]}
                            scene={scene}
                            item={one}
                            extra={{ style: { '--i': index } as CSSProperties }}
                        />
                    </Fragment>
                ))}
            </Tag>
        );
    }

    return (
        <Tag ref={extra?.ref} className={className} style={style} {...attributes}>
            {node.children?.map((child, index) => (
                <Fragment key={index}>
                    {child.space && ' '}
                    <DesignNode node={child} scene={scene} item={item} />
                </Fragment>
            ))}
        </Tag>
    );
}
