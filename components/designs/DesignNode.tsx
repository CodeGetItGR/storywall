import { type CSSProperties, Fragment, type ReactNode, type RefCallback } from 'react';

import { Dust } from '@/components/designs/Dust';
import { GameArea } from '@/components/designs/GameArea';
import { LetterText } from '@/components/designs/LetterText';
import type { DesignParts } from '@/components/designs/parts/parts';
import type { DesignGame } from '@/hooks/useDesignGame';
import { useTypedText } from '@/hooks/useTypedText';
import type { DrawingTag } from '@/lib/designs/contract';
import type { DesignNode as Node, DesignPack } from '@/lib/designs/format';
import { looksOf } from '@/lib/designs/looks';
import { attributesOf, isThere, ownOf, photoOf, type ShownScene, textOf } from '@/lib/designs/shown';
import { inlineStyle, styleOver } from '@/lib/designs/styles';
import { hostTextStyle } from '@/lib/designs/textStyle';
import type { DesignedSection, DesignItem } from '@/lib/designs/values/types';
import type { RenderContext } from '@/lib/invitation/render';
import { type InvitationTextProps, readTextField } from '@/lib/invitation/textEditing';
import { cn } from '@/lib/utils';

export type DesignScene = ShownScene & {
    pack: DesignPack;
    // Each picture's address, by its id in the pack.
    urls: Readonly<Record<string, string>>;
    parts: DesignParts;
    // What runs in the play area (data-game).
    game?: DesignGame;
    // The saved section, for the texts a host types in and the look the host gave them.
    section?: DesignedSection;
    ctx: Pick<RenderContext, 'renderText' | 'hint'>;
    // The section is on screen or about to be, so all its pictures are fetched. By itself a browser would wait for each in
    // a row that goes sideways until it is pulled into view, and it would come in late.
    isNear: boolean;
};

type DesignNodeProps = {
    node: Node;
    scene: DesignScene;
    // The item it is drawn for, inside a list.
    item?: DesignItem;
    // What the app adds to this element: an item's number, a section's name. end: something of the app's after all in it.
    extra?: { ref?: RefCallback<HTMLElement>; style?: CSSProperties; attributes?: Record<string, string | undefined>; end?: ReactNode };
};

// The app's parts that work while the host edits: what they added has tools of its own, a row still goes sideways, and an
// account, a phone or an email is typed in its place, with a popup for each other link. A tap on any other would leave the
// editor or send something.
const WORKS_IN_EDIT: readonly string[] = ['extras', 'scroll-buttons', 'gift-details', 'links'];

type HostTextProps = Pick<DesignScene, 'ctx'> &
    Pick<InvitationTextProps, 'tag' | 'id' | 'className' | 'style' | 'hint'> & { section: DesignedSection; path: string; shown: string };

// A text of the event while the host edits it: the editor's own typing, on the design's element.
function HostText({ section, ctx, path, shown, hint, ...look }: HostTextProps) {
    const target = { kind: 'field' as const, sectionId: section.id, path };
    const value = useTypedText(target, readTextField(section, path) ?? shown, shown);
    return ctx.renderText?.({ target, value, hint: hint ?? ctx.hint?.(section, path), ...look });
}

// One element of a design, and everything in it.
export function DesignNode({ node, scene, item, extra }: DesignNodeProps) {
    const { pack, urls, values, parts, section, ctx, lang } = scene;
    const { tag, marks = {} } = node;
    const loading = scene.isNear ? 'eager' : 'lazy';
    if (!isThere(node, scene, item)) return null;
    // A drawing is written here as any other element is. Typed as one, its ref and its styles would be another kind's.
    const Tag = tag as Exclude<typeof tag, DrawingTag>;
    const className = cn('dz', node.classes);
    const style = { ...inlineStyle(node.style, pack.id), ...extra?.style };
    const attributes = { ...node.draw, ...attributesOf(node, scene, item), ...extra?.attributes };

    // A text of the event, typed in place while the host edits
    if (marks.text) {
        const text = textOf(marks.text, scene, item);
        if (!text) return null;
        const chosen = text.path ? hostTextStyle(section?.textStyles[text.path]) : {};
        const own = styleOver(style, chosen);
        const isPlaced = 'textAlign' in chosen || 'marginTop' in chosen || 'marginBottom' in chosen;
        const classes = cn(className, isPlaced && 'dz_placed');
        if (text.field)
            return (
                <Tag className={classes} style={own} {...attributes}>
                    {text.field}
                </Tag>
            );
        if (section && ctx.renderText && text.path) {
            const look = { tag: Tag, id: node.id, className: classes, style: own };
            return <HostText section={section} ctx={ctx} path={text.path} shown={text.shown} hint={text.hint} {...look} />;
        }
        if (!text.shown.trim()) return null;
        const clock = text.timer ? { role: 'timer', 'aria-label': text.timer } : undefined;
        return (
            <Tag className={classes} style={own} {...attributes} {...clock}>
                {marks.letters === undefined ? text.shown : <LetterText text={text.shown} hasOwnColor={'color' in chosen} />}
            </Tag>
        );
    }

    // A photo of the event, which fills the element
    if (marks.photo) {
        const photo = photoOf(scene, item);
        if (!photo) return null;
        const { url, alt, imageY, tools } = photo;
        const position = imageY === undefined ? undefined : { objectPosition: `50% ${imageY}%` };
        const picture = url !== undefined && (
            // eslint-disable-next-line @next/next/no-img-element -- its size is the design's, and its address may be a signed one
            <img src={url} alt={alt} loading={loading} decoding="async" draggable={false} className="dz_photo" style={position} />
        );
        if (!tools)
            return (
                <Tag className={className} style={style} {...attributes}>
                    {picture}
                </Tag>
            );
        // The host's buttons can't stand in a button, so one is a plain box for as long as they are there.
        const Place = tag === 'button' ? 'div' : Tag;
        const own = tag === 'button' ? { ...attributes, type: undefined, 'aria-label': undefined } : attributes;
        return (
            <Place className={cn(className, 'dz_photo-place')} style={style} {...own}>
                {picture}
                <div className="dz_photo-tools">{tools}</div>
            </Place>
        );
    }

    // A part of the app. The class lets the design's styles for [data-part] into it.
    if (marks.app) {
        const part = ownOf<DesignParts[keyof DesignParts]>(parts, marks.app)?.(item);
        if (part === undefined || part === null || typeof part === 'boolean') return null;
        return (
            <Tag className={cn(className, 'dz_part')} style={style} {...attributes} inert={scene.isTyping && !WORKS_IN_EDIT.includes(marks.app)}>
                {part}
            </Tag>
        );
    }

    // A picture of the design
    if (tag === 'img') {
        const picture = node.picture ? pack.pictures[node.picture] : undefined;
        if (!node.picture || !picture) return null;
        return (
            // eslint-disable-next-line @next/next/no-img-element -- drawn at the size the design gives it, from files already small
            <img
                src={urls[node.picture]}
                alt={picture.alt[lang]}
                width={picture.width}
                height={picture.height}
                loading={loading}
                decoding="async"
                draggable={false}
                className={className}
                style={style}
                {...attributes}
            />
        );
    }
    if (tag === 'br') return <br className={className} style={style} {...attributes} />;

    // A list, with a space between two items as between any two elements of a page
    if (marks.each !== undefined) {
        const looks = node.children ?? [];
        // Never a list inside a list: everybody would be drawn again for everybody.
        if (item || !looks.length || !values.items.length) return null;
        const chosen = looksOf(values.items, looks);
        return (
            <Tag ref={extra?.ref} className={className} style={{ ...style, '--count': values.items.length } as CSSProperties} {...attributes}>
                {values.items.map((one, index) => (
                    // Another look is drawn from the start: changed in place, it could stay unseen or lose what the host chose.
                    <Fragment key={`${one.id} ${chosen[index]}`}>
                        {index > 0 && ' '}
                        <DesignNode
                            node={looks[chosen[index]]}
                            scene={scene}
                            item={one}
                            extra={{
                                style: { '--i': index } as CSSProperties,
                                attributes: { 'data-dz-item': '', 'data-now': one.now ? '' : undefined, 'data-new': one.fresh ? '' : undefined },
                            }}
                        />
                    </Fragment>
                ))}
            </Tag>
        );
    }

    // The game: a copy of a look for each balloon in the air, and none before it starts
    if (marks.game !== undefined) {
        const { children: looks = [] } = node;
        const played = { game: scene.game, looks, urls, isNear: scene.isNear, result: textOf('result', scene)?.shown ?? '' };
        return (
            <GameArea tag={Tag} className={className} style={style} attributes={attributes} {...played}>
                {scene.game?.flying.map(({ key, look, x, y, time }) => (
                    <DesignNode
                        key={key}
                        node={looks[look]}
                        scene={scene}
                        extra={{
                            style: { '--x': x, '--y': y, '--time': `${time}ms` } as CSSProperties,
                            attributes: { 'data-flying': String(key) },
                        }}
                    />
                ))}
            </GameArea>
        );
    }

    const artTools = scene.photoArt?.includes(node) && (item ?? values).photo?.artTools;
    return (
        <Tag ref={extra?.ref} className={cn(className, artTools && 'dz_photo-place')} style={style} {...attributes}>
            {node.children?.map((child, index) => (
                <Fragment key={index}>
                    {child.space && ' '}
                    <DesignNode node={child} scene={scene} item={item} />
                </Fragment>
            ))}
            {artTools && <div className="dz_photo-tools">{artTools}</div>}
            {extra?.end}
            {tag === 'section' && marks.burst === 'dust' && <Dust section={scene.name} />}
        </Tag>
    );
}
