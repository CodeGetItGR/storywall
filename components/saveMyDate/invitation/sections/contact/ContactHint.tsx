import { type ContactFields, contactLinks } from '@/lib/invitation/contactLinks';
import type { RenderContext } from '@/lib/invitation/render';
import type { InvitationSection } from '@/lib/invitation/sections';

type ContactHintProps = { section: InvitationSection; fields: ContactFields; ctx: RenderContext; path?: string };

// The phone's grey hint where the icons go, while the host has filled in no way to reach them (KAN-294). Guests,
// and a contact with a link, get nothing.
export function ContactHint({ section, fields, ctx, path = 'phone' }: ContactHintProps) {
    const hint = contactLinks(fields).length === 0 ? ctx.hint?.(section, path) : undefined;
    return hint ? (
        <p className="smd-text-hint" data-text-path={path}>
            {hint}
        </p>
    ) : null;
}
