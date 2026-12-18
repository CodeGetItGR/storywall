import type { LinkButtonTarget } from '@/lib/invitation/linkButtons';
import type { RenderContext } from '@/lib/invitation/render';

type LinkButtonProps = { target: LinkButtonTarget; href: string; className: string; ctx: RenderContext };

// A section's link button (a stay's website or map, a place's map). Guests get the link when there is one. In edit
// mode the editor's tool draws it, empty or not, and opens its one link in a popup (KAN-326).
export function LinkButton({ target, href, className, ctx }: LinkButtonProps) {
    const tool = ctx.canvasTools?.linkButton;
    if (tool) return tool(target, className);
    if (!href) return null;
    return (
        <a className={className} href={href} target="_blank" rel="noopener">
            {target.label}
        </a>
    );
}
