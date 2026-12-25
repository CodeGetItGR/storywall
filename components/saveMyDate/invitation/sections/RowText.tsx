import type { CSSProperties } from 'react';

import { InvitationText } from '@/components/saveMyDate/invitation/InvitationText';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type RowTextProps = {
    section: InvitationSection;
    // `items.<id>.<field>`
    path: string;
    value: string;
    ctx: RenderContext;
    tag?: 'span' | 'div';
    className?: string;
};

const NO_STYLE: CSSProperties = {};

// One text of a list row (a question, a schedule time). The editor opens it for typing in place (KAN-326); its look
// comes from the section's style group, so it has no text-block class and no style of its own. Guests get the value.
export function RowText({ section, path, value, ctx, tag = 'span', className = '' }: RowTextProps) {
    return (
        <InvitationText
            render={ctx.renderText}
            target={{ sectionId: section.id, kind: 'field', path }}
            value={value}
            hint={ctx.hint?.(section, path)}
            path={ctx.hint && path}
            tag={tag}
            className={className}
            style={NO_STYLE}
        />
    );
}
