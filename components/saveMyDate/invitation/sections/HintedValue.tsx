import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type HintedValueProps = { section: InvitationSection; path: string; value: string; ctx: RenderContext };

// A value the host fills in from the section's settings (a schedule row, a question). Empty, it shows the host its
// grey hint (KAN-294); guests get the value alone.
export function HintedValue({ section, path, value, ctx }: HintedValueProps) {
    const hint = value.trim() ? undefined : ctx.hint?.(section, path);
    return hint ? <span className="smd-text-hint">{hint}</span> : value;
}
