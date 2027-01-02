import type { InvitationTextProps, TextRenderer } from '@/lib/invitation/textEditing';

type Props = InvitationTextProps & {
    // The editor's own drawing of a text, from the render context. Guests' pages have none,
    // so they render plain text on the server and never load the editor's code.
    render?: TextRenderer;
    // The path of the field it draws, in a host's picture alone: the setup wizard shows the one being typed in.
    path?: string;
};

// A text of the invitation: plain for guests, editable in place in the editor. A host's still picture of a section
// (the Add list's) shows an empty field's hint; guests' pages have no hints (KAN-294).
export function InvitationText({ render, path, ...props }: Props) {
    if (render) return render(props);
    const { tag: Tag, className, style, value, display, hint } = props;
    const shown = display ?? value;
    return (
        <Tag className={className} style={style} data-text-path={path}>
            {hint && !shown.trim() ? <span className="smd-text-hint">{hint}</span> : shown}
        </Tag>
    );
}
