import { InvitationText } from '@/components/saveMyDate/invitation/InvitationText';
import type { RenderContext, TextContrast } from '@/lib/invitation/render';
import { type FieldTag, ownFieldTextCss } from '@/lib/invitation/sectionCss';
import type { InvitationSection } from '@/lib/invitation/sections';

type HintedValueProps = {
    section: InvitationSection;
    path: string;
    value: string;
    contrast: TextContrast;
    ctx: RenderContext;
    tag?: FieldTag;
};

// A list item's text (a schedule row, a question). The editor opens it for typing in place with the text toolbar
// (KAN-279); empty, it shows the host its grey hint (KAN-294); guests get the value alone. The list's own look draws it,
// with only what the host set on this text on top.
export function HintedValue({ section, path, value, contrast, ctx, tag = 'span' }: HintedValueProps) {
    return (
        <InvitationText
            render={ctx.renderText}
            target={{ sectionId: section.id, kind: 'field', path }}
            value={value}
            hint={ctx.hint?.(section, path)}
            tag={tag}
            className=""
            style={ownFieldTextCss(section, path, contrast, ctx)}
        />
    );
}
